import CoreHaptics
import UIKit

/// Turns the game's named haptic moments into Core Haptics patterns.
/// Pattern data comes from the game (js/haptic-patterns.js) in a "configure" message,
/// so tuning never needs a rebuild.
@MainActor
final class Haptics {
    private var engine: CHHapticEngine?
    private var patterns: [String: [String: Any]] = [:]
    private var players: [Int: CHHapticAdvancedPatternPlayer] = [:]
    private let supported = CHHapticEngine.capabilitiesForHardware().supportsHaptics

    init() {
        guard supported else { return }
        makeEngine()
        let center = NotificationCenter.default
        center.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.stopAll() }
        }
        center.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { try? self?.engine?.start() }
        }
    }

    private func makeEngine() {
        do {
            let e = try CHHapticEngine()
            e.playsHapticsOnly = true
            e.isAutoShutdownEnabled = true
            e.resetHandler = { [weak self] in
                guard let self else { return }
                Task { @MainActor in
                    self.players.removeAll()
                    try? self.engine?.start()
                }
            }
            e.stoppedHandler = { [weak self] _ in
                guard let self else { return }
                Task { @MainActor in self.players.removeAll() }
            }
            try e.start()
            engine = e
        } catch {
            engine = nil
        }
    }

    // MARK: Messages from the game

    func handle(op: String, body: [String: Any]) {
        guard supported else { return }
        switch op {
        case "configure":
            if let p = body["patterns"] as? [String: [String: Any]] { patterns = p }
        case "play":
            if let name = body["name"] as? String { play(name) }
        case "start":
            if let name = body["name"] as? String, let id = int(body["id"]) { start(name, id: id) }
        case "update":
            if let id = int(body["id"]) {
                update(id, intensity: float(body["intensity"]) ?? 1, sharpness: float(body["sharpness"]) ?? 0)
            }
        case "stop":
            if let id = int(body["id"]) { stop(id) }
        case "stopAll":
            stopAll()
        default:
            break
        }
    }

    // MARK: Playback

    private func play(_ name: String) {
        guard let engine, let pattern = makePattern(name) else { return }
        do {
            try engine.start()
            let player = try engine.makePlayer(with: pattern)
            try player.start(atTime: CHHapticTimeImmediate)
        } catch {}
    }

    private func start(_ name: String, id: Int) {
        guard let engine, let pattern = makePattern(name) else { return }
        do {
            try engine.start()
            let player = try engine.makeAdvancedPlayer(with: pattern)
            if (patterns[name]?["loop"] as? Bool) == true {
                player.loopEnabled = true
                player.loopEnd = pattern.duration
            }
            try player.start(atTime: CHHapticTimeImmediate)
            players[id] = player
        } catch {}
    }

    private func update(_ id: Int, intensity: Float, sharpness: Float) {
        guard let player = players[id] else { return }
        let params = [
            CHHapticDynamicParameter(parameterID: .hapticIntensityControl, value: intensity, relativeTime: 0),
            CHHapticDynamicParameter(parameterID: .hapticSharpnessControl, value: sharpness, relativeTime: 0),
        ]
        try? player.sendParameters(params, atTime: CHHapticTimeImmediate)
    }

    private func stop(_ id: Int) {
        try? players[id]?.stop(atTime: CHHapticTimeImmediate)
        players[id] = nil
    }

    func stopAll() {
        for player in players.values { try? player.stop(atTime: CHHapticTimeImmediate) }
        players.removeAll()
    }

    // MARK: Building patterns from the game's JSON

    private func makePattern(_ name: String) -> CHHapticPattern? {
        guard let p = patterns[name], let rawEvents = p["events"] as? [[String: Any]] else { return nil }
        var events: [CHHapticEvent] = []
        for e in rawEvents {
            let params = [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: float(e["intensity"]) ?? 0.5),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: float(e["sharpness"]) ?? 0.5),
            ]
            let time = TimeInterval(float(e["time"]) ?? 0)
            if (e["type"] as? String) == "continuous" {
                let duration = TimeInterval(float(e["duration"]) ?? 0.2)
                events.append(CHHapticEvent(eventType: .hapticContinuous, parameters: params, relativeTime: time, duration: duration))
            } else {
                events.append(CHHapticEvent(eventType: .hapticTransient, parameters: params, relativeTime: time))
            }
        }
        var curves: [CHHapticParameterCurve] = []
        for c in (p["curves"] as? [[String: Any]]) ?? [] {
            let points = ((c["points"] as? [[Any]]) ?? []).compactMap { pt -> CHHapticParameterCurve.ControlPoint? in
                guard pt.count == 2, let t = float(pt[0]), let v = float(pt[1]) else { return nil }
                return CHHapticParameterCurve.ControlPoint(relativeTime: TimeInterval(t), value: v)
            }
            guard !points.isEmpty else { continue }
            let id: CHHapticDynamicParameter.ID = (c["param"] as? String) == "sharpness" ? .hapticSharpnessControl : .hapticIntensityControl
            curves.append(CHHapticParameterCurve(parameterID: id, controlPoints: points, relativeTime: TimeInterval(float(c["time"]) ?? 0)))
        }
        return try? CHHapticPattern(events: events, parameterCurves: curves)
    }

    private func float(_ v: Any?) -> Float? { (v as? NSNumber)?.floatValue }
    private func int(_ v: Any?) -> Int? { (v as? NSNumber)?.intValue }
}
