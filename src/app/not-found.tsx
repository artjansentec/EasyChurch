import { BotaoLink } from "@/components/ui";
import { TelaAviso } from "@/components/tela-aviso";

// Endereço que não existe (ou evento/pessoa que foi apagado).
export default function NaoEncontrada() {
  return (
    <TelaAviso titulo="Página não encontrada" texto="Esse endereço não existe ou o que estava aqui foi apagado.">
      <BotaoLink href="/escala">Voltar ao início</BotaoLink>
    </TelaAviso>
  );
}
