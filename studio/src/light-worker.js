export function inWorker(create, warp) {
  let run, outlets
  self.onmessage = ({ data }) => {
    if (data.inbox) {
      data.inbox.onmessage = self.onmessage
      return
    }
    if (data.outlets) {
      outlets = data.outlets
      self.postMessage({ started: true })
      return
    }
    run ??= create(data.lane, warp)
    if (outlets) {
      // Worker-to-worker transfers let the browser keep drawing while a new
      // bouquet is unpacked. Each mesh is clustered once. Only the small
      // common shadow cloud is cloned, all shading buffers move to one lane.
      const parts = run({ ...data, split: outlets.length })
      outlets.forEach((port, lane) => {
        const sources = parts[lane]
        const buffers = []
        for (const part of sources)
          for (const a of Object.values(part))
            if (ArrayBuffer.isView(a) && a !== part.cloud)
              buffers.push(a.buffer)
        const send = () => port.postMessage({ ...data, sources, lane }, buffers)
        // Stagger only speculative preparation. Changes made by the user
        // should always go straight to every available lane.
        if (
          data.reference &&
          !data.opening &&
          !data.objects &&
          outlets.length >= 10
        )
          setTimeout(send, lane * 12)
        else send()
      })
      return
    }
    const offsets = []
    const start = performance.now()
    const result = run({ ...data, offsets })
    self.postMessage(
      { result, offsets, ms: performance.now() - start },
      result.filter(Boolean).map((a) => a.buffer),
    )
  }
}
