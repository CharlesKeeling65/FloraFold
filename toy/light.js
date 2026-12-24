// A same-origin classic worker also works where the host blocks Blob URLs.
import { inWorker } from '../studio/src/light-worker.js'
import { makeTransport } from '../studio/src/transport.js'
import { compression } from '../studio/src/elastic-field.js'
inWorker(makeTransport, compression)
