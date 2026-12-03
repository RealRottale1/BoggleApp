import ExpoModulesCore

public class BoggleSolverModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BoggleSolver")

    // Runs off the JS thread. The word list is bundled into the app by the
    // withBoggleWords config plugin (plugins/withBoggleWords.js).
    AsyncFunction("solve") { (board: String) -> [String: Any] in
      guard let path = Bundle.main.path(forResource: "boggleWords", ofType: "txt") else {
        throw Exception(name: "DictionaryMissing", description: "boggleWords.txt is not in the app bundle.")
      }
      return try BoggleSolverBridge.solve(board: board, dictionaryPath: path)
    }
  }
}
