import test from 'node:test'
import assert from 'node:assert/strict'
import { buildEmbedUrls } from './ntvsApi.js'

test('current Bears/Lions schedule keeps both direct player feeds', () => {
  const hd = 'https://taifood-blog.asia/embed/nfl/2026-11-26/chi-det'
  const feeds = buildEmbedUrls({ sources: [
    { source: 'nfl', id: 'ppv-32685-main', url: hd },
    { source: 'chicagobearsatdetroi-1', id: 'ppv-32685-alt1', url: hd + '_540p' },
  ] })
  assert.deepEqual(feeds.map(feed => feed.urls[0]), [hd, hd + '_540p'])
  assert.equal(feeds[1].label, 'Stream 540p')
})

test('legacy feeds still use the chosen mirror and resolved alternative', () => {
  const feeds = buildEmbedUrls({ id: 'event', sources: [
    { source: 'admin', id: 'old-event' }, { source: 'echo' },
  ] }, 'embed.st', 'https://ntvs.cx/embed?t=example')
  assert.equal(feeds[0].urls.length, 3)
  assert.equal(feeds[0].urls[0], 'https://embed.st/embed/admin/old-event/1')
  assert.equal(feeds[1].urls[0], 'https://ntvs.cx/embed?t=example')
})

test('invalid destinations are rejected and repeated feeds appear once', () => {
  const valid = 'https://taifood-blog.asia/embed/nfl-network'
  const sources = [valid, valid, 'javascript:alert(1)', 'https://example.com/embed/x',
    'https://taifood-blog.asia.evil.example/embed/x', 'https://user@taifood-blog.asia/embed/x',
    'https://taifood-blog.asia:444/embed/x', 'https://taifood-blog.asia/other', 'broken']
    .map(url => ({ source: 'nfl', url }))
  assert.deepEqual(buildEmbedUrls({ sources }).map(feed => feed.urls[0]), [valid])
  assert.deepEqual(buildEmbedUrls({}), [])
})
