#if os(iOS)
import SwiftUI

@available(iOS 27.1, *)
@MainActor
public struct SpatialHingeReader<Content: View>: View {
    public struct Sample: Equatable {
        public let angleDegrees: Double?
        public let isPartiallyOpen: Bool
        public let horizontalSeam: Double?
    }

    @State private var hinge: DeviceHinge?
    private let enabled: Bool
    private let content: (Sample) -> Content

    public init(enabled: Bool = true, @ViewBuilder content: @escaping (Sample) -> Content) {
        self.enabled = enabled
        self.content = content
    }

    public var body: some View {
        GeometryReader { geometry in
            let bounds = CGRect(origin: .zero, size: geometry.size)
            let partial = self.enabled && self.hinge?.status == .partiallyOpen
            let seam = partial ? Self.horizontalDivision(geometry, bounds: bounds) : nil
            self.content(Sample(angleDegrees: self.enabled ? self.hinge?.angle.degrees : nil,
                                isPartiallyOpen: partial, horizontalSeam: seam))
        }
        .onHingeChange(isEnabled: enabled) { _, context in hinge = context.hinge }
        .onChange(of: enabled) { _, active in if !active { hinge = nil } }
    }

    private static func horizontalDivision(_ geometry: GeometryProxy, bounds: CGRect) -> Double? {
        guard bounds.width > 0, bounds.height > 0 else { return nil }
        return geometry.reservedRegions(kind: .division, layoutDirectionBehavior: .fixed)
            .map { $0.frame.intersection(bounds) }
            .filter {
                !$0.isNull && $0.width >= bounds.width * 0.85 && $0.width > $0.height &&
                $0.midY > bounds.height * 0.20 && $0.midY < bounds.height * 0.80
            }
            .min { abs($0.midY - bounds.midY) < abs($1.midY - bounds.midY) }
            .map { Double($0.midY / bounds.height) }
    }
}
#endif
