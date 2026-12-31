import XCTest

// WebKit exposes pressed buttons as different accessibility roles on
// different iOS releases. Follow what users hear, then tap the real control.
final class OfflineUITests: XCTestCase {
  @MainActor func testWindowsill() {
    continueAfterFailure = false
    let app = XCUIApplication()
    func launchInPortrait() {
      XCUIDevice.shared.orientation = .portrait
      app.launch()
      XCUIDevice.shared.orientation = .portrait
      XCTAssertTrue(app.windows.firstMatch.waitForExistence(timeout: 15))
    }
    launchInPortrait()

    func photograph(_ name: String) {
      let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
      shot.name = name
      shot.lifetime = .keepAlways
      add(shot)
    }
    func find(_ text: String, timeout: Double = 25, button: Bool = false) -> XCUIElement {
      let visible = NSPredicate(format: "label CONTAINS %@ OR identifier == %@", text, text)
      let matches = button ? app.buttons : app.descendants(matching: .any)
      let element = matches.matching(visible).firstMatch
      if !element.waitForExistence(timeout: timeout) {
        photograph("Missing")
        XCTFail("Could not find \(text)\n" + String(app.debugDescription.prefix(9000)))
      }
      return element
    }
    // AX may report the whole scroll document even on a short screen.
    // Drag within the visible window, avoiding the fixed navigation bar.
    func reveal(_ item: XCUIElement) {
      let window = app.windows.firstMatch
      for _ in 0..<5 {
        let bounds = window.frame
        let rect = item.frame
        if rect.isEmpty || bounds.isEmpty { break }
        let center = CGPoint(x: rect.midX, y: rect.midY)
        if bounds.contains(center) && item.isHittable { break }
        let below = rect.midY > bounds.maxY - 78
        let above = rect.midY < bounds.minY + 68
        if !below && !above { break }
        let low = window.coordinate(withNormalizedOffset: CGVector(dx: 0.52, dy: 0.71))
        let high = window.coordinate(withNormalizedOffset: CGVector(dx: 0.52, dy: 0.31))
        let start = below ? low : high
        start.press(forDuration: 0.06, thenDragTo: below ? high : low)
      }
      let ready = XCTNSPredicateExpectation(
        predicate: NSPredicate(format: "hittable == true"), object: item)
      XCTAssertEqual(XCTWaiter.wait(for: [ready], timeout: 15), .completed)
      let frame = item.frame
      XCTAssertTrue(window.frame.contains(CGPoint(x: frame.midX, y: frame.midY)))
    }
    func enter() {
      let room = app.links.matching(NSPredicate(format: "label CONTAINS %@", "花房")).firstMatch
      XCTAssertTrue(room.waitForExistence(timeout: 45), String(app.debugDescription.prefix(3200)))
      // A cold iPad window can become accessible while its scene is
      // still activating. Retry only the idempotent navigation link.
      let prompt = app.descendants(matching: .any)
        .matching(NSPredicate(format: "label CONTAINS %@", "今日练习")).firstMatch
      room.tap()
      if !prompt.waitForExistence(timeout: 6) {
        photograph("AfterFirstTap")
        room.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
      }
      _ = find("今日练习")
    }

    enter()
    find("布置花房").tap()
    for title in ["夏荷", "暖石拱廊", "完成"] {
      let item = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", title)).firstMatch
      XCTAssertTrue(item.waitForExistence(timeout: 15))
      item.tap()
    }
    find("黄昏").tap()
    find("中间").tap()
    photograph("Window")
    find("用这束创作", button: true).tap()
    let saveNames = NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@", "存到我的作品", "保存")
    let save = app.buttons.matching(saveNames).firstMatch
    XCTAssertTrue(save.waitForExistence(timeout: 45), String(app.debugDescription.prefix(6000)))
    let active = XCTNSPredicateExpectation(
      predicate: NSPredicate(format: "hittable == true"), object: save)
    XCTAssertEqual(
      XCTWaiter.wait(for: [active], timeout: 55), .completed,
      String(app.debugDescription.prefix(6000)))
    photograph("Editor")
    save.tap()
    find("保存作品", button: true).tap()
    find("摆进花房", timeout: 45, button: true).tap()
    find("左侧", button: true).tap()
    _ = find("继续创作", button: true)
    // Record the work shown in the left slot, independently of its pressed
    // button / switch accessibility role. Never repopulate it after relaunch.
    let slots = app.descendants(matching: .any)
    let left = slots.matching(NSPredicate(format: "label BEGINSWITH %@", "左侧，")).firstMatch
    XCTAssertTrue(left.waitForExistence(timeout: 15))
    let placed = left.label
    XCTAssertTrue(placed.hasPrefix("左侧，荷风"), "The left slot must hold the saved lotus")
    app.terminate()
    launchInPortrait()
    enter()
    _ = find("夏荷 · 暖石拱廊")
    let restored = slots.matching(NSPredicate(format: "label == %@", placed)).firstMatch
    XCTAssertTrue(restored.waitForExistence(timeout: 25), "The saved left slot changed")
    // A cold WebKit scene can expose the restored flowers without the
    // selection toolbar. Use the real slot once to request it. A missing
    // work, an example instead of an editable work, or a missing album fails.
    let resume = app.buttons.matching(NSPredicate(format: "label == %@", "继续创作")).firstMatch
    if !resume.waitForExistence(timeout: 6) {
      photograph("RestoredBeforeSelection")
      print("Reselecting the restored left display to show its actions")
      reveal(restored)
      restored.tap()
    }
    let edit = find("继续创作", button: true)
    reveal(edit)
    photograph("Reopened")
    let album = app.links.matching(NSPredicate(format: "label CONTAINS %@", "成长相册")).firstMatch
    XCTAssertTrue(album.waitForExistence(timeout: 20))
    album.tap()
    _ = find("补记心情", button: true)
    let copy = find("从这一版继续", button: true)
    // The accessibility tree can be ready before the first visible frame
    // on a cold iPad. Wait for the rendered control, then verify that
    // opening its confirmation is non-destructive.
    reveal(copy)
    photograph("Album")
    copy.tap()
    _ = find("另存并打开", button: true)
    find("取消", button: true).tap()
    _ = find("补记心情", button: true)

    // Exercise the lazy transfer bundle under the app's real URL scheme.
    // Never type a password, open a personal file or share a journal in UI tests.
    let transfer = find("备份与迁移", button: true)
    reveal(transfer)
    transfer.tap()
    _ = find("从文件恢复", button: true)
    find("导出整库备份", button: true).tap()
    _ = find("生成备份", button: true)
    let back = find("返回", button: true)
    reveal(back)
    back.tap()
    _ = find("从文件恢复", button: true)
    _ = find("导出整库备份", button: true)
    find("关闭", button: true).tap()

    // Re-enter the same work from its album. The update action belongs to
    // saved works only. Do not tap it or create a second history entry.
    let reopen = find("继续创作", button: true)
    reveal(reopen)
    reopen.tap()
    let workTitle = String(placed.dropFirst("左侧，".count))
    _ = find("修改作品名称，" + workTitle, timeout: 45, button: true)
    let store = app.buttons.matching(saveNames).firstMatch
    XCTAssertTrue(store.waitForExistence(timeout: 45))
    reveal(store)
    store.tap()
    _ = find("更新作品", button: true)
    _ = find("另存副本", button: true)
    photograph("RestoredEditor")
  }
}
