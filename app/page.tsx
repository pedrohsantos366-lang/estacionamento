'use client';

import { useEffect, useState } from 'react';
import mqtt from 'mqtt';

const BROKER = 'wss://iot.coreflux.cloud:443/mqtt';
const PREFIXO = 'senai_estacionamento';
const FILTRO = `${PREFIXO}/vaga/+/estado`;
const LIMITE_MS = 15000; // Extra: sem notícia há mais de 15 s

type Vaga = { estado: string; visto: number };
type Situacao = 'livre' | 'ocupada' | 'offline';

export default function Painel() {
  const [vagas, setVagas] = useState<Record<string, Vaga>>({});
  const [conectado, setConectado] = useState(false);
  const [agora, setAgora] = useState(0); // Extra: o relógio do painel (preenchido no useEffect)

  useEffect(() => {
    const cliente = mqtt.connect(BROKER, {
      clientId: 'painel-' + Math.random().toString(16).slice(2, 10),
    });

    cliente.on('connect', () => {
      setConectado(true);
      cliente.subscribe(FILTRO); // um filtro só, com curinga +
    });

    cliente.on('message', (topico, payload) => {
      // topico = senai_estacionamento/vaga/<codigo>/estado
      const codigo = topico.split('/')[2];
      const estado = payload.toString().trim();

      setVagas((anterior) => ({
        ...anterior,
        [codigo]: { estado, visto: Date.now() },
      }));
    });

    cliente.on('close', () => setConectado(false));

    return () => {
      cliente.end(true); // NÃO APAGAR
    };
  }, []);

  // Extra: não existe evento para "nada aconteceu", então o painel olha o relógio
  useEffect(() => {
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const codigos = Object.keys(vagas).sort((a, b) =>
    a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })
  );

  const situacao = (v: Vaga): Situacao => {
    if (v.estado === 'offline' || agora - v.visto > LIMITE_MS) return 'offline';
    return v.estado === 'ocupada' ? 'ocupada' : 'livre';
  };

  const situacoes = codigos.map((c) => situacao(vagas[c]));
  const livres = situacoes.filter((s) => s === 'livre').length;
  const ocupadas = situacoes.filter((s) => s === 'ocupada').length;
  const offline = situacoes.filter((s) => s === 'offline').length;

  const icones: Record<Situacao, string> = {
    livre: '🅿️',
    ocupada: '🚗',
    offline: '💤',
  };

  return (
    <>
      <span className="status">
        <span className={'ponto ' + (conectado ? 'on' : 'off')}></span>
        {conectado ? 'conectado ao broker' : 'desconectado'}
      </span>

      <section className="resumo">
        <div className="stat livre">
          <div className="rotulo">Vagas livres</div>
          <div className="numero">{livres}</div>
        </div>
        <div className="stat ocupada">
          <div className="rotulo">Ocupadas</div>
          <div className="numero">{ocupadas}</div>
        </div>
        <div className="stat offline">
          <div className="rotulo">Offline</div>
          <div className="numero">{offline}</div>
        </div>
      </section>

      <section className="mapa">
        {codigos.map((codigo, i) => (
          <div key={codigo} className={'vaga ' + situacoes[i]}>
            <div className="icone">{icones[situacoes[i]]}</div>
            <div className="nome">{codigo}</div>
            <span className="selo">{situacoes[i]}</span>
          </div>
        ))}
      </section>

      <section className="patio">
        <h2>Pátio</h2>
        <div className="asfalto">
          <div className="pista"></div>
          <div className="baias">
            {codigos.map((codigo, i) => (
              <div key={codigo} className={'baia ' + situacoes[i]}>
                <span className="letra">P</span>
                <span className="placa">{codigo}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}