// swift-tools-version: 5.8
import PackageDescription

let package = Package(
    name: "Spatial",
    platforms: [.iOS(.v15), .macOS(.v12)],
    products: [.library(name: "SpatialCore", targets: ["SpatialCore"])],
    targets: [
        .target(name: "SpatialCore"),
        .testTarget(name: "SpatialCoreTests", dependencies: ["SpatialCore"])
    ]
)
