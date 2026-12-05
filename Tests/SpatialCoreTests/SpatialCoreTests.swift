import XCTest
@testable import SpatialCore

final class SpatialCoreTests: XCTestCase {
    func testFoldMatchesAcrossComplementaryViewports() throws {
        let fold = try FoldedDisplay(widthPixels: 600, heightPixels: 860, seam: 0.42, angle: 110, width: 2)
        XCTAssertEqual(fold.upper.bottomLeft, fold.lower.topLeft)
        XCTAssertEqual(fold.upperLength / Double(fold.split), fold.lowerLength / Double(860 - fold.split), accuracy: 1e-12)
        let eye = SIMD3<Double>(0.2, 1.7, 3.2)
        let ray = eye * 0.2 + SIMD3<Double>(0.3, 0, 0) * 0.8
        let a = try ScreenCamera(panel: fold.upper, eye: eye).project(ray)
        let b = try ScreenCamera(panel: fold.lower, eye: eye).project(ray)
        XCTAssertEqual(a.x, b.x, accuracy: 1e-10)
        XCTAssertEqual(a.y, -1, accuracy: 1e-10)
        XCTAssertEqual(b.y, 1, accuracy: 1e-10)
    }

    func testStereoEyeOrderAndFilters() throws {
        let cameras = try Stereo.cameras(aspect: 1.5, separation: 0.16, distance: 3)
        let plane = SIMD3<Double>(0.4, 0.2, 0)
        XCTAssertEqual(try cameras[0].project(plane).x, try cameras[1].project(plane).x, accuracy: 1e-10)
        let near = SIMD3<Double>(0.4, 0.2, 0.8)
        XCTAssertNotEqual(try cameras[0].project(near).x, try cameras[1].project(near).x)
        XCTAssertEqual(Stereo.Order.parallel.indices, [0, 1])
        XCTAssertEqual(Stereo.Order.cross.indices, [1, 0])
        let left = SIMD3<UInt8>(12, 90, 60), right = SIMD3<UInt8>(52, 120, 240)
        XCTAssertEqual(Stereo.Filter.redCyan.combine(left: left, right: right), SIMD3<UInt8>(12, 120, 240))
        XCTAssertEqual(Stereo.Filter.redBlue.combine(left: left, right: right), SIMD3<UInt8>(12, 0, 240))
    }

    func testInvalidFoldAndBehindScreenViewpoint() throws {
        XCTAssertThrowsError(try FoldedDisplay(widthPixels: 600, heightPixels: 860, seam: 0, angle: 110, width: 2))
        let fold = try FoldedDisplay(widthPixels: 600, heightPixels: 860, seam: 0.42, angle: 110, width: 2)
        XCTAssertThrowsError(try ScreenCamera(panel: fold.lower, eye: SIMD3(0, -1, 3)))
    }
}
