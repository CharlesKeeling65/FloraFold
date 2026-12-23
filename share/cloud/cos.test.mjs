import assert from 'node:assert/strict'
import test from 'node:test'
import { createCosStore } from './cos.mjs'

const env = { COS_BUCKET: 'example-1250000000', COS_REGION: 'ap-guangzhou' }
const id = 'ab01'.repeat(8)
const limit = 3 * 1024 * 1024

test('COS object stays private, uses the intended key and forbids overwrite', async () => {
  const calls = []
  const sdk = {
    async putObject(opts) {
      calls.push(opts)
    },
    async getObject(opts) {
      calls.push(opts)
      return { Body: calls[0].Body, statusCode: 200 }
    },
    async deleteObject(opts) {
      calls.push(opts)
    },
  }
  const store = await createCosStore(env, sdk)
  const data = Buffer.alloc(limit)
  await store.put(id, data)
  assert.equal(await store.get(id), data)
  await store.remove(id)
  for (const opt of calls) {
    assert.equal(opt.Bucket, env.COS_BUCKET)
    assert.equal(opt.Region, env.COS_REGION)
    assert.equal(opt.Key, 'gifts/v1/30d/' + id + '.bin')
  }
  await store.remove('1'.repeat(32))
  assert.match(calls[3].Key, /^gifts\/v1\/7d\//)
  assert.equal(calls[0].ACL, 'private')
  assert.equal(calls[0].ContentType, 'application/octet-stream')
  assert.equal(calls[0].Headers['x-cos-forbid-overwrite'], 'true')
  assert.equal(calls[0].CacheControl, 'private, no-store')
  assert.equal(calls[1].Range, 'bytes=0-' + limit)
})

test('reject invalid endpoint, missing role credentials, invalid ID and body', async () => {
  await assert.rejects(createCosStore(env), { code: 'STORAGE_CONFIG' })
  for (const bad of [
    { COS_BUCKET: 'test.example-1234' },
    { COS_REGION: 'ap-east/other' },
  ]) {
    await assert.rejects(createCosStore({ ...env, ...bad }, {}), {
      code: 'STORAGE_CONFIG',
    })
  }
  const store = await createCosStore(env, {})
  for (const bad of [
    '../other',
    id.toUpperCase(),
    id + '/',
    id.slice(1),
    [id],
  ]) {
    await assert.rejects(store.get(bad), { code: 'INVALID_ID' })
  }
  for (const data of ['data', Buffer.alloc(0), Buffer.alloc(limit + 1)]) {
    await assert.rejects(store.put(id, data), { code: 'INVALID_OBJECT' })
  }
})

test('missing keys and repeated deletes are harmless, bucket failures and conflicts stay distinct', async () => {
  const missing = async () => {
    throw { statusCode: 404, code: 'NoSuchKey' }
  }
  const store = await createCosStore(env, {
    getObject: missing,
    deleteObject: missing,
    async putObject() {
      throw { statusCode: 409, error: { Code: 'FileAlreadyExists' } }
    },
  })
  assert.equal(await store.get(id), null)
  await store.remove(id)
  await store.remove(id)
  await assert.rejects(store.put(id, Buffer.of(1)), { code: 'EXISTS' })
  const broken = await createCosStore(env, {
    async getObject() {
      throw {
        statusCode: 404,
        code: 'NoSuchBucket',
        headers: { authorization: 'hidden' },
      }
    },
  })
  await assert.rejects(
    broken.get(id),
    (e) =>
      e.code === 'STORAGE_ERROR' &&
      !String(e.stack + JSON.stringify(e)).includes('hidden'),
  )
})

test('range read accepts only complete bounded bodies, refuses redirects', async () => {
  const Body = Buffer.of(1, 2)
  const read = async (result) =>
    (
      await createCosStore(env, {
        async getObject() {
          return result
        },
      })
    ).get(id)
  assert.equal(
    await read({
      Body,
      statusCode: 206,
      headers: { 'content-range': 'bytes 0-1/2' },
    }),
    Body,
  )
  for (const result of [
    { Body: Buffer.alloc(limit + 1) },
    { Body: 'other' },
    { Body, statusCode: 302 },
    { Body, statusCode: 206, headers: { 'content-range': 'bytes 0-1/5' } },
  ])
    await assert.rejects(read(result), { code: 'STORAGE_ERROR' })
})
