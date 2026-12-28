// An observer may have just assigned src while native lazy loading still
// has no current request. Wait for that exact image, then check the decoder.
module.exports = async function checkCover(page, tile) {
  await tile.scrollIntoViewIfNeeded()
  const image = await tile.locator('img[src]').elementHandle()
  try {
    await page.waitForFunction(
      i => i.isConnected && i.currentSrc === i.src && i.complete && i.naturalWidth > 0,
      image,
    )
    await image.evaluate(i => i.decode())
  } finally {
    await image.dispose()
  }
}
