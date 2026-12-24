// Answers with Apple's on-device model. Reads one JSON request per line, and only answers the latest one.
// Built by `npm run build`, and run by the launcher.
import Foundation
import FoundationModels

struct Request: Decodable {
    let id: Int
    let instructions: String
    let prompt: String
}

struct Response: Encodable {
    let id: Int
    let text: String
}

func respond(to request: Request) async {
    let session = LanguageModelSession(instructions: request.instructions)
    // Deprecated, but its replacement is missing from the macOS 26 SDK
    let options = GenerationOptions(
        sampling: .greedy,
        maximumResponseTokens: 16
    )
    // A refusal or a failure means no suggestion
    let text = (try? await session.respond(to: request.prompt, options: options).content) ?? ""

    if Task.isCancelled {
        return
    }

    var line = (try? JSONEncoder().encode(Response(id: request.id, text: text))) ?? Data()

    line.append(0x0A)
    FileHandle.standardOutput.write(line)
}

guard case .available = SystemLanguageModel.default.availability else {
    FileHandle.standardError.write(Data("Apple Intelligence is not available: turn it on in System Settings.\n".utf8))
    exit(2)
}

LanguageModelSession().prewarm()

var current: Task<Void, Never>?

while let line = readLine() {
    guard let request = try? JSONDecoder().decode(Request.self, from: Data(line.utf8)) else {
        continue
    }

    current?.cancel()
    current = Task.detached {
        await respond(to: request)
    }
}
