import { DurableObject } from 'cloudflare:workers';
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { nextOccurrence, parseSchedule, refreshSchedule } from './schedule.mjs';

const RECORD = 'reminders';
const TEST = 'testAt';
const GRACE_MS = 5 * 60_000;
const supportedHost = host => host === 'fcm.googleapis.com' || host === 'updates.push.services.mozilla.com' ||
  host === 'push.apple.com' || host.endsWith('.push.apple.com') || host.endsWith('.notify.windows.com');
const keyPattern = value => typeof value === 'string' && /^[A-Za-z0-9_-]+$/.test(value);
const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

function parseSubscription(value) {
  const endpoint = new URL(value?.endpoint ?? '');
  const {p256dh, auth} = value?.keys ?? {};
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.port ||
    !supportedHost(endpoint.hostname) || endpoint.href.length > 1600 ||
    !keyPattern(p256dh) || p256dh.length !== 87 || !keyPattern(auth) || auth.length !== 22) {
    throw new Error('Unsupported browser push subscription');
  }
  return {endpoint: endpoint.href, expirationTime: null, keys: {p256dh, auth}};
}

export class PushKeys extends DurableObject {
  async getKeys() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const saved = await this.ctx.storage.get('vapid');
      if (saved) return saved;
      const keys = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']);
      const {d} = await crypto.subtle.exportKey('jwk', keys.privateKey);
      const publicKey = encode(await crypto.subtle.exportKey('raw', keys.publicKey));
      const config = {publicKey, privateKey: d};
      await this.ctx.storage.put('vapid', config);
      return config;
    });
  }
}

export class ReminderDevice extends DurableObject {
  async update(input) {
    let plan;
    let subscription;
    try {
      plan = parseSchedule(input);
      subscription = parseSubscription(input.subscription);
    } catch {
      return {status: 400, body: {error: 'The browser subscription or reminder schedule is invalid.'}};
    }
    return this.ctx.blockConcurrencyWhile(async () => {
      const current = await this.ctx.storage.get(RECORD);
      const now = Date.now();
      const reminders = refreshSchedule(plan.reminders, plan.timeZone, current, now);
      const next = {timeZone: plan.timeZone, subscription, reminders};
      await this.ctx.storage.put(RECORD, next);
      await this.setNextAlarm(next, await this.ctx.storage.get(TEST));
      return {status: 200, body: {scheduled: reminders.filter(item => item.next).length}};
    });
  }

  async test() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const device = await this.ctx.storage.get(RECORD);
      if (!device) return {status: 409, body: {error: 'Enable web reminders before testing.'}};
      const testAt = Date.now() + 15_000;
      await this.ctx.storage.put(TEST, testAt);
      await this.setNextAlarm(device, testAt);
      return {status: 202, body: {seconds: 15}};
    });
  }

  async disconnect() {
    return this.ctx.blockConcurrencyWhile(async () => {
      await this.ctx.storage.deleteAlarm();
      await this.ctx.storage.deleteAll();
      return {status: 200, body: {ok: true}};
    });
  }

  async setNextAlarm(device, testAt, retryAt = 0) {
    let next = testAt ?? Infinity;
    for (const reminder of device.reminders) next = Math.min(next, reminder.next?.at ?? Infinity);
    if (Number.isFinite(next)) await this.ctx.storage.setAlarm(Math.max(Date.now(), next, retryAt));
    else await this.ctx.storage.deleteAlarm();
  }

  async alarm() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const device = await this.ctx.storage.get(RECORD);
      if (!device) return;
      const now = Date.now();
      const testAt = await this.ctx.storage.get(TEST);
      const due = device.reminders.filter(item => item.next && item.next.at <= now);
      const testing = testAt !== undefined && testAt <= now;
      const current = due.filter(item => item.next.at > now - GRACE_MS);
      const testVisible = testing && testAt > now - GRACE_MS;
      if (current.length || testVisible) {
        const delivery = current[0]?.next;
        try {
          const keys = await this.env.KEYS.getByName('vapid').getKeys();
          const tag = delivery ? `hub-${Math.floor(delivery.at / 60_000)}` : 'hub-test-reminder';
          const payload = await buildPushPayload({
            data: JSON.stringify({
              tag,
              test: !delivery,
              eventId: current[0]?.id,
              day: delivery?.day,
            }),
            options: {ttl: 300, urgency: 'high', topic: tag},
          }, device.subscription, {...keys, subject: this.env.APP_URL});
          const response = await fetch(device.subscription.endpoint, {
            ...payload, redirect: 'manual', signal: AbortSignal.timeout(7_000),
          });
          if (response.status === 404 || response.status === 410) {
            await this.ctx.storage.deleteAlarm();
            await this.ctx.storage.deleteAll();
            return;
          }
          if (!response.ok) throw new Error('Push provider rejected delivery');
        } catch {
          // Retain the occurrence, with the same collapse tag, for a bounded retry.
          await this.setNextAlarm(device, testAt, now + 30_000);
          return;
        }
      }
      const dueIds = new Set(due.map(item => item.id));
      device.reminders = device.reminders.map(item => dueIds.has(item.id)
        ? {...item, next: nextOccurrence(item, device.timeZone, now)}
        : item);
      await this.ctx.storage.put(RECORD, device);
      if (testing) await this.ctx.storage.delete(TEST);
      await this.setNextAlarm(device, testing ? undefined : testAt);
    });
  }
}

export default {
  async fetch(request, env) {
    const origin = new URL(env.APP_URL).origin;
    if (request.headers.get('Origin') !== origin) return new Response('Forbidden', {status: 403});
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers});
    const json = (body, status = 200) => Response.json(body, {status, headers});
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!(await env.REQUEST_LIMIT.limit({key: ip})).success) return json({error: 'Please wait and try again.'}, 429);
    const path = new URL(request.url).pathname;
    if (request.method === 'GET' && path === '/v1/key') {
      const {publicKey} = await env.KEYS.getByName('vapid').getKeys();
      return json({publicKey});
    }
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('Authorization') ?? '')?.[1];
    if (!token) return json({error: 'Invalid device authorization.'}, 401);
    const device = env.DEVICES.getByName(token);
    let result;
    if (request.method === 'PUT' && path === '/v1/reminders') {
      try {
        const body = await request.text();
        if (body.length > 35_000) return json({error: 'The reminder schedule is too large.'}, 413);
        result = await device.update(JSON.parse(body));
      } catch {
        return json({error: 'The reminder schedule couldn’t be saved.'}, 400);
      }
    } else if (request.method === 'DELETE' && path === '/v1/reminders') {
      result = await device.disconnect();
    } else if (request.method === 'POST' && path === '/v1/test') {
      result = await device.test();
    } else {
      return json({error: 'Route not found.'}, 404);
    }
    return json(result.body, result.status);
  },
};
