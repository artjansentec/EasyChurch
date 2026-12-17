import { gerarEscala, textoWhatsApp, type Funcao, type Pessoa } from "@/lib/escala";

const funcoes: Funcao[] = [
  { id: "escola_dominical", nome: "Escola Dominical", vagas: 1 },
  { id: "abertura", nome: "Abertura", vagas: 1 },
  { id: "canticos", nome: "Cânticos", vagas: 1 },
  { id: "ceia", nome: "Ceia", vagas: 1 },
  { id: "ajudantes", nome: "Ajudantes", vagas: 2 },
  { id: "leitura", nome: "Leitura", vagas: 1 },
  { id: "mensagem", nome: "Mensagem", vagas: 1 },
];

// Dados fictícios só para demonstração, até o cadastro real existir.
const demo: Pessoa[] = [
  { id: "marcos", nome: "Marcos", preferencias: { escola_dominical: "gosta", mensagem: "pode" } },
  { id: "pedro", nome: "Pedro", preferencias: { abertura: "gosta", leitura: "gosta", ceia: "pode" } },
  { id: "lucas", nome: "Lucas", preferencias: { canticos: "gosta" } },
  { id: "felipe", nome: "Felipe", preferencias: { ceia: "gosta", leitura: "gosta" } },
  { id: "tiago", nome: "Tiago", preferencias: { ajudantes: "gosta", abertura: "pode" } },
  { id: "simao", nome: "Simão", preferencias: { ajudantes: "gosta" } },
  { id: "estevao", nome: "Estêvão", preferencias: { mensagem: "gosta", leitura: "pode" } },
  { id: "andre", nome: "André", preferencias: { canticos: "pode", ajudantes: "pode" } },
];

export default function Home() {
  const data = "2026-12-20";
  const escala = gerarEscala({
    domingos: [data],
    funcoes,
    pessoas: demo,
    combinacoes: [["leitura", "ceia"]],
    seed: 2026,
  });
  const nome = (id: string | null) => demo.find((p) => p.id === id)?.nome ?? "—";
  const linhas = funcoes.map((f) => ({
    funcao: f.nome,
    nomes: escala.filter((e) => e.funcaoId === f.id && e.pessoaId).map((e) => nome(e.pessoaId)),
  }));

  return (
    <main className="wrap">
      <header>
        <span className="cruz" aria-hidden />
        <div>
          <h1>EasyChurch</h1>
          <p className="muted">Igreja de Cristo · em construção</p>
        </div>
      </header>

      <section className="card">
        <h2>Prévia da escala (dados fictícios)</h2>
        <table>
          <thead>
            <tr>
              <th>Função</th>
              <th>Escalado</th>
              <th>Backup</th>
            </tr>
          </thead>
          <tbody>
            {escala.map((e, i) => (
              <tr key={i}>
                <td>{funcoes.find((f) => f.id === e.funcaoId)?.nome}</td>
                <td>{nome(e.pessoaId)}</td>
                <td className="muted">{nome(e.backupId)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Texto para o WhatsApp</h2>
        <pre className="wa">{textoWhatsApp(data, linhas)}</pre>
      </section>
    </main>
  );
}
