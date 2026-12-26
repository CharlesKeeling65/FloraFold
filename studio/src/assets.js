// Node loads the same Web pack for tests and the recipe tool. Pages loads
// it separately to keep application updates independent of the large file.
import '../../docs/flowers.js'
import './all-parts.js'
export default globalThis.FloraFoldPack
