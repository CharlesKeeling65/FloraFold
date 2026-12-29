import XCTest

// Real Simulator gestures, WebKit, storage and a complete app process restart.
final class OfflineUITests: XCTestCase {
  @MainActor func testWindowsill() {
    continueAfterFailure = false
    let app = XCUIApplication()
    app.launch()
    let web = app.webViews.firstMatch
    let room = web.links.matching(NSPredicate(format: "label CONTAINS %@", "花房")).firstMatch
    XCTAssertTrue(room.waitForExistence(timeout: 35), String(app.debugDescription.prefix(1400)))
    room.tap()
    let dusk = web.buttons["黄昏"]
    XCTAssertTrue(dusk.waitForExistence(timeout: 12))
    dusk.tap()
    let study = web.buttons.matching(NSPredicate(format: "label CONTAINS %@", "去练习")).firstMatch
    XCTAssertTrue(study.waitForExistence(timeout: 12))
    let piece = web.buttons.matching(NSPredicate(format: "label CONTAINS %@", "中间")).firstMatch
    XCTAssertTrue(piece.waitForExistence(timeout: 12))
    piece.tap()
    let use = web.buttons.matching(NSPredicate(format: "label CONTAINS %@", "用这束创作")).firstMatch
    XCTAssertTrue(use.waitForExistence(timeout: 12))
    use.tap()
    let save = web.buttons.matching(
      NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@", "存到我的作品", "保存")
    ).firstMatch
    XCTAssertTrue(save.waitForExistence(timeout: 35), String(app.debugDescription.prefix(2100)))
    let active = XCTNSPredicateExpectation(
      predicate: NSPredicate(format: "hittable == true"), object: save)
    XCTAssertEqual(XCTWaiter.wait(for: [active], timeout: 35), .completed)
    save.tap()
    let write = web.buttons.matching(NSPredicate(format: "label CONTAINS %@", "保存作品")).firstMatch
    XCTAssertTrue(write.waitForExistence(timeout: 12), String(app.debugDescription.prefix(2100)))
    write.tap()
    let place = web.buttons.matching(NSPredicate(format: "label CONTAINS %@", "摆进花房")).firstMatch
    XCTAssertTrue(place.waitForExistence(timeout: 30), String(app.debugDescription.prefix(2100)))
    place.tap()
    let left = web.buttons.matching(NSPredicate(format: "label CONTAINS %@", "左侧")).firstMatch
    XCTAssertTrue(left.waitForExistence(timeout: 20))
    left.tap()
    let edit = web.buttons.matching(NSPredicate(format: "label CONTAINS %@", "继续创作")).firstMatch
    XCTAssertTrue(edit.waitForExistence(timeout: 12))
    app.terminate()
    app.launch()
    XCTAssertTrue(room.waitForExistence(timeout: 30))
    room.tap()
    XCTAssertTrue(edit.waitForExistence(timeout: 20))
  }
}
