import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Painel do estacionamento',
  description: 'Vagas da turma em tempo real via MQTT',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="conteudo">
          <header className="topo">
            <h1>Estacionamento — turma da noite</h1>
            <p>Painel em tempo real via MQTT</p>
          </header>
          {children}
          <footer className="rodape">
            Sem notícia há mais de 15 s a vaga fica cinza e sai da contagem.
          </footer>
        </div>
      </body>
    </html>
  );
}
