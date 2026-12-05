import Foundation

public enum ProjectionError: Error {
    case invalidGeometry, nonRectangularScreen, invalidViewpoint
}

public struct Panel: Equatable, Sendable {
    public let bottomLeft: SIMD3<Double>
    public let bottomRight: SIMD3<Double>
    public let topLeft: SIMD3<Double>

    public init(bottomLeft: SIMD3<Double>, bottomRight: SIMD3<Double>, topLeft: SIMD3<Double>) {
        self.bottomLeft = bottomLeft
        self.bottomRight = bottomRight
        self.topLeft = topLeft
    }
}

public struct FoldedDisplay: Sendable {
    public let split: Int
    public let upperLength: Double
    public let lowerLength: Double
    public let upper: Panel
    public let lower: Panel

    public init(widthPixels: Int, heightPixels: Int, seam: Double, angle: Double, width: Double = 2) throws {
        guard widthPixels > 0, heightPixels >= 2, heightPixels <= Int32.max,
              seam.isFinite, seam > 0, seam < 1, angle.isFinite, angle > 0, angle <= 180,
              width.isFinite, width > 0 else { throw ProjectionError.invalidGeometry }
        split = min(heightPixels - 1, max(1, Int((Double(heightPixels) * seam).rounded())))
        let scale = width / Double(widthPixels)
        upperLength = scale * Double(split)
        lowerLength = scale * Double(heightPixels - split)
        let theta = angle * .pi / 180
        let left = -width / 2
        let right = width / 2
        let leftJoint = SIMD3(left, 0, 0)
        let rightJoint = SIMD3(right, 0, 0)
        upper = Panel(bottomLeft: leftJoint, bottomRight: rightJoint,
                      topLeft: SIMD3(left, upperLength * sin(theta), upperLength * cos(theta)))
        lower = Panel(bottomLeft: SIMD3(left, 0, lowerLength), bottomRight: SIMD3(right, 0, lowerLength),
                      topLeft: leftJoint)
    }
}

public struct ScreenCamera: Sendable {
    public let eye: SIMD3<Double>
    public let right: SIMD3<Double>
    public let up: SIMD3<Double>
    public let normal: SIMD3<Double>
    public let near: Double
    public let bounds: SIMD4<Double>

    public init(panel: Panel, eye: SIMD3<Double>, near: Double = 0.1) throws {
        guard near.isFinite, near > 0 else { throw ProjectionError.invalidGeometry }
        let right = try Self.unit(panel.bottomRight - panel.bottomLeft)
        let up = try Self.unit(panel.topLeft - panel.bottomLeft)
        guard abs(Self.dot(right, up)) <= 1e-8 else { throw ProjectionError.nonRectangularScreen }
        let normal = SIMD3(right.y * up.z - right.z * up.y, right.z * up.x - right.x * up.z,
                           right.x * up.y - right.y * up.x)
        let ray = panel.bottomLeft - eye
        let depth = -Self.dot(ray, normal)
        guard depth.isFinite, depth > 0 else { throw ProjectionError.invalidViewpoint }
        let scale = near / depth
        self.eye = eye
        self.right = right
        self.up = up
        self.normal = normal
        self.near = near
        bounds = SIMD4(Self.dot(right, ray), Self.dot(right, panel.bottomRight - eye),
                       Self.dot(up, ray), Self.dot(up, panel.topLeft - eye)) * scale
    }

    public func project(_ point: SIMD3<Double>) throws -> SIMD3<Double> {
        let ray = point - eye
        let depth = -Self.dot(ray, normal)
        guard depth.isFinite, depth > 0 else { throw ProjectionError.invalidViewpoint }
        let scale = near / depth
        let x = 2 * (Self.dot(ray, right) * scale - bounds.x) / (bounds.y - bounds.x) - 1
        let y = 2 * (Self.dot(ray, up) * scale - bounds.z) / (bounds.w - bounds.z) - 1
        return SIMD3(x, y, depth)
    }

    private static func dot(_ a: SIMD3<Double>, _ b: SIMD3<Double>) -> Double {
        a.x * b.x + a.y * b.y + a.z * b.z
    }

    private static func unit(_ value: SIMD3<Double>) throws -> SIMD3<Double> {
        let magnitude = sqrt(dot(value, value))
        guard magnitude.isFinite, magnitude > 0 else { throw ProjectionError.invalidGeometry }
        return value / magnitude
    }
}

public enum Stereo {
    public enum Order {
        case parallel, cross
        public var indices: [Int] { self == .parallel ? [0, 1] : [1, 0] }
    }

    public enum Filter {
        case redCyan, redBlue
        public func combine(left: SIMD3<UInt8>, right: SIMD3<UInt8>) -> SIMD3<UInt8> {
            SIMD3(left.x, self == .redCyan ? right.y : 0, right.z)
        }
    }

    public static func cameras(aspect: Double, separation: Double, distance: Double,
                               height: Double = 2) throws -> [ScreenCamera] {
        guard [aspect, distance, height].allSatisfy({ $0.isFinite && $0 > 0 }),
              separation.isFinite, separation >= 0 else { throw ProjectionError.invalidGeometry }
        let y = height / 2, x = y * aspect
        let plane = Panel(bottomLeft: SIMD3(-x, -y, 0), bottomRight: SIMD3(x, -y, 0),
                          topLeft: SIMD3(-x, y, 0))
        let half = separation / 2
        return try [-half, half].map { try ScreenCamera(panel: plane, eye: SIMD3($0, 0, distance)) }
    }
}
