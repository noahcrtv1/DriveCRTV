// Lê a imagem de cada página de um PDF com o leitor de texto do próprio Mac.
// Uso: swift ocr_mac.swift livro.pdf livro.txt [rapido]   (pdf_texto.py --ocr chama este)
// O modo preciso às vezes não carrega. Aí o script passa sozinho para o rápido, que erra mais.
import AppKit
import Foundation
import PDFKit
import Vision

func sair(_ aviso: String) -> Never {
  FileHandle.standardError.write((aviso + "\n").data(using: .utf8)!)
  exit(1)
}

let a = CommandLine.arguments
guard a.count >= 3 else { sair("Uso: swift ocr_mac.swift livro.pdf livro.txt [rapido]") }
guard let livro = PDFDocument(url: URL(fileURLWithPath: a[1])) else { sair("O Mac não conseguiu abrir este PDF") }

var paginas: [String] = [], falhas = 0, erro = ""
var rapido = a.count > 3 && a[3] == "rapido"

func ler(_ foto: CGImage) throws -> String {
  let pedido = VNRecognizeTextRequest()
  pedido.recognitionLevel = rapido ? .fast : .accurate
  pedido.recognitionLanguages = ["pt-BR"]
  pedido.usesLanguageCorrection = false  // não "corrige" grafia antiga
  try VNImageRequestHandler(cgImage: foto, options: [:]).perform([pedido])
  return (pedido.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n") + "\n"
}

for i in 0..<livro.pageCount {
  autoreleasepool {
    var texto = ""
    defer { paginas.append(texto) }
    guard let p = livro.page(at: i) else { falhas += 1; return }
    let b = p.bounds(for: .mediaBox), largura: CGFloat = 3000
    let foto = p.thumbnail(of: NSSize(width: largura, height: largura * b.height / b.width), for: .mediaBox)
    var r = NSRect(origin: .zero, size: foto.size)
    guard let cg = foto.cgImage(forProposedRect: &r, context: nil, hints: nil) else { falhas += 1; return }
    // livro aberto: metade esquerda, depois metade direita
    let w = cg.width, h = cg.height
    let partes = w > h
      ? [CGRect(x: 0, y: 0, width: w / 2, height: h), CGRect(x: w / 2, y: 0, width: w - w / 2, height: h)]
      : [CGRect(x: 0, y: 0, width: w, height: h)]
    for parte in partes {
      guard let c = cg.cropping(to: parte) else { continue }
      do {
        do { texto += try ler(c) } catch {
          if rapido { throw error }
          rapido = true
          FileHandle.standardError.write("O modo preciso falhou. Lendo no modo rápido, que erra mais\n".data(using: .utf8)!)
          texto += try ler(c)
        }
      } catch {
        falhas += 1
        erro = error.localizedDescription
      }
    }
  }
}
if falhas > 0 { FileHandle.standardError.write("\(falhas) partes não foram lidas. \(erro)\n".data(using: .utf8)!) }
if falhas > 0 && paginas.allSatisfy({ $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }) {
  sair("O leitor do Mac não funcionou. Nada foi gravado")
}
do { try paginas.joined(separator: "\n\u{0C}\n").write(toFile: a[2], atomically: true, encoding: .utf8) }
catch { sair("Não deu para gravar: \(error.localizedDescription)") }
