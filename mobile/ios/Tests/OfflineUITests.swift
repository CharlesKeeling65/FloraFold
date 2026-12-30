import XCTest

// WebKit exposes pressed buttons as different accessibility roles on
// different iOS releases. Follow what users hear, then tap the real control.
final class OfflineUITests: XCTestCase {
  @MainActor func testWindowsill() {
    continueAfterFailure = false
    let app = XCUIApplication()
    app.launch()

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
    app.terminate()
    app.launch()
    enter()
    _ = find("继续创作", button: true)
    _ = find("夏荷 · 暖石拱廊")
    photograph("Reopened")
    let album = app.links.matching(NSPredicate(format: "label CONTAINS %@", "成长相册")).firstMatch
    XCTAssertTrue(album.waitForExistence(timeout: 20))
    album.tap()
    _ = find("补记心情", button: true)
    _ = find("从这一版继续", button: true)
    photograph("Album")
  }
}
