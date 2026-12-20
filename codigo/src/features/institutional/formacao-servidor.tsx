"use client";
/**
 * F2 · Formação MIL lida e gravada no servidor (`/api/formacao/*`), desde
 * 11/12/2026. As telas F continuam lendo um mapa de registros com as mesmas
 * chaves do protótipo (`registrosComoRecords`); o formulário versionado
 * (`FormacaoForm`) tem a mesma composição do `SavedForm` e grava pelo
 * servidor, com versão esperada e chave de operação. Regras, permissões e
 * categoria D são do servidor (src/server/servicos/formacao.ts).
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { enviarApi, novaChave, useLeitura, type Leitura } from "@/infrastructure/api-portal";
import { RecordForm, type FormField, type Values } from "@/components/organisms/record-form";
import { Section } from "@/components/molecules/section";
import {
  EU,
  anexosDoRegistro,
  ofertaComoOffer,
  registrosComoRecords,
  versaoAtual,
  type AnexoFormacaoServidor,
  type AreaMinistranteServidor,
  type DesenvolvimentoServidor,
  type MinistranteServidor,
  type FormacaoProfessorServidor,
  type GestaoFormacaoServidor,
  type OfertaTela,
  type ProfessorFormacaoServidor,
  type RegistroTela,
  type TipoFormacaoServidor,
} from "@/domain/formacao-servidor";
import type { Profile } from "@/domain/models";
import { EsperaServidor } from "@/features/professor/servidor";
import { History } from "./shared";

export interface DadosFormacao {
  offers: OfertaTela[];
  records: Record<string, RegistroTela>;
  professores: ProfessorFormacaoServidor[];
  anexos: AnexoFormacaoServidor[];
  ministrantes: MinistranteServidor[];
  /** F-11: profissionais com conta ativa (designação de ministrante). */
  profissionais: ProfessorFormacaoServidor[];
  /** F-12: participantes de cada oferta ministrada. */
  participantes: (ProfessorFormacaoServidor & { ofertaId: string })[];
  inscritos: { ofertaId: string; total: number }[];
  recarregar: () => void;
}

const VAZIO: Omit<DadosFormacao, "recarregar" | "offers" | "records"> = {
  professores: [],
  anexos: [],
  ministrantes: [],
  profissionais: [],
  participantes: [],
  inscritos: [],
};

const Contexto = createContext<DadosFormacao>({
  offers: [],
  records: {},
  ...VAZIO,
  recarregar() {},
});

/** Dados da Formação MIL do provedor mais próximo. */
export const useFormacao = () => useContext(Contexto);

function Provedor<T extends { ofertas: FormacaoProfessorServidor["ofertas"] }>({
  leitura,
  title,
  profile,
  montar,
  children,
}: {
  leitura: Leitura<T>;
  title: string;
  profile: Profile;
  montar: (d: T) => Partial<DadosFormacao> & { records: Record<string, RegistroTela> };
  children: ReactNode;
}) {
  const valor = useMemo<DadosFormacao | undefined>(
    () =>
      leitura.dados
        ? {
            ...VAZIO,
            offers: leitura.dados.ofertas.map(ofertaComoOffer),
            ...montar(leitura.dados),
            recarregar: leitura.recarregar,
          }
        : undefined,
    // `montar` é estável por provedor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [leitura.dados, leitura.recarregar],
  );
  const espera = EsperaServidor({
    leituras: [leitura],
    title,
    label: "Carregando a Formação MIL",
    profile,
  });
  if (espera || !valor) return espera;
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** F-01 a F-09 · catálogo e registros do próprio professor. */
export function FormacaoProfessorProvider({ children }: { children: ReactNode }) {
  const leitura = useLeitura<FormacaoProfessorServidor>("/api/formacao/");
  return (
    <Provedor
      leitura={leitura}
      title="Formação MIL"
      profile="professor"
      montar={(d) => ({
        records: registrosComoRecords(d.registros, d.ofertas, () => EU),
        anexos: d.anexos,
        ministrantes: d.ministrantes,
        inscritos: d.inscritos ?? [],
      })}
    >
      {children}
    </Provedor>
  );
}

/**
 * F-11 · gestão (Coordenação ou Direção). Formação externa, validação e
 * síntese ficam na chave do professor (`external:<id>`); o encaminhamento,
 * em `referral:<oferta>:<professor>`.
 */
export function GestaoFormacaoProvider({ children }: { children: ReactNode }) {
  const leitura = useLeitura<GestaoFormacaoServidor>("/api/formacao/gestao/");
  return (
    <Provedor
      leitura={leitura}
      title="Gestão da formação MIL"
      profile="coordenacao"
      montar={(d) => ({
        records: registrosComoRecords(d.registros, d.ofertas, (id) => id, true),
        professores: d.professores,
        profissionais: d.profissionais,
        anexos: d.anexos,
        ministrantes: d.ministrantes,
        inscritos: d.inscritos ?? [],
      })}
    >
      {children}
    </Provedor>
  );
}

/**
 * F-10 · síntese e evidências de um professor (categoria D). A Direção
 * informa a finalidade (DI-08), que o servidor registra na auditoria.
 */
export function DesenvolvimentoProvider({
  professorId,
  finalidade,
  children,
}: {
  professorId: string;
  finalidade?: string;
  children: ReactNode;
}) {
  const leitura = useLeitura<DesenvolvimentoServidor>(
    `/api/formacao/professores/${professorId}/` +
      (finalidade ? `?finalidade=${encodeURIComponent(finalidade)}` : ""),
  );
  return (
    <Provedor
      leitura={leitura}
      title="Síntese de desenvolvimento"
      profile="coordenacao"
      montar={(d) => ({
        records: registrosComoRecords(d.registros, d.ofertas, (id) => id),
        professores: [d.professor],
        anexos: d.anexos,
        ministrantes: d.ministrantes,
        inscritos: d.inscritos ?? [],
      })}
    >
      {children}
    </Provedor>
  );
}

/**
 * Formulário versionado da Formação MIL: mesma composição do `SavedForm`
 * (título, campos, histórico de versões), gravado no servidor.
 */
export function FormacaoForm({
  tipo,
  recordKey,
  title,
  fields,
  ofertaId,
  professorId,
  finalidade,
  initial = {},
  plain = false,
  onSaved,
}: {
  tipo: TipoFormacaoServidor;
  recordKey: string;
  title: string;
  fields: FormField[];
  ofertaId?: string;
  professorId?: string;
  finalidade?: string;
  initial?: Values;
  plain?: boolean;
  onSaved?: () => void;
}) {
  const { records, recarregar } = useFormacao();
  const record = records[recordKey];
  const versao = versaoAtual(record);
  const form = (
    <RecordForm
      key={recordKey + versao}
      id={"institutional:" + recordKey + ":" + (versao || "")}
      fields={fields}
      initial={
        {
          ...initial,
          ...Object.fromEntries(Object.entries(record ?? {}).filter(([, v]) => typeof v === "string")),
        } as Values
      }
      onSubmit={async (v) => {
        await enviarApi("/api/formacao/registros/", {
          chaveOperacao: novaChave(),
          tipo,
          ofertaId: ofertaId ?? null,
          professorId: professorId ?? null,
          versaoEsperada: versao,
          campos: v,
          ...(finalidade ? { finalidade } : {}),
        });
        recarregar();
      }}
      onSaved={onSaved}
    />
  );
  if (plain) return form;
  return (
    <Section title={title}>
      {form}
      {record !== undefined && <History record={record} />}
    </Section>
  );
}

/** F-12 · Área do ministrante: ofertas ministradas, participantes e registros. */
export function AreaMinistranteProvider({ children }: { children: ReactNode }) {
  const leitura = useLeitura<AreaMinistranteServidor>("/api/formacao/ministrante/");
  return (
    <Provedor
      leitura={leitura}
      title="Área do ministrante"
      profile="professor"
      montar={(d) => ({
        records: registrosComoRecords(d.registros, d.ofertas, (id) => id, true),
        anexos: d.anexos,
        ministrantes: d.ministrantes,
        inscritos: d.inscritos ?? [],
        participantes: d.participantes,
      })}
    >
      {children}
    </Provedor>
  );
}

const TIPOS_ARQUIVO = ["application/pdf", "image/png", "image/jpeg", "text/plain"];
const LIMITE = 2 * 1024 * 1024;

const lerBase64 = (f: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] || "");
    r.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    r.readAsDataURL(f);
  });

/**
 * Anexos de um registro (ESC-49; VJ-15 liberada para a Formação): lista com
 * download e, para quem grava o registro, envio de PDF, PNG, JPG ou TXT de
 * até 2 MB. O anexo fica preso à versão vigente; o servidor confere o tipo
 * pelo conteúdo e a permissão.
 */
export function AnexosFormacao({
  tipo,
  ofertaId,
  professorId,
  recordKey,
  podeEnviar = false,
  finalidade,
}: {
  tipo: TipoFormacaoServidor;
  ofertaId: string | null;
  professorId?: string | null;
  recordKey: string;
  podeEnviar?: boolean;
  finalidade?: string;
}) {
  const { anexos, records, recarregar } = useFormacao();
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const lista = anexosDoRegistro(anexos, tipo, ofertaId, professorId);
  const existe = versaoAtual(records[recordKey]) > 0;
  const sufixo = finalidade ? `?finalidade=${encodeURIComponent(finalidade)}` : "";
  return (
    <div className="topic">
      {lista.length > 0 && (
        <ul>
          {lista.map((a) => (
            <li key={a.id}>
              <a href={`/api/formacao/anexos/${a.id}/${sufixo}`} download={a.nome}>
                {a.nome}
              </a>{" "}
              · {Math.max(1, Math.round(a.tamanho / 1024))} KB · {a.autorNome}
            </li>
          ))}
        </ul>
      )}
      {podeEnviar &&
        (existe ? (
          <label className="field">
            Anexar comprovante ou evidência
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              disabled={enviando}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (file.size > LIMITE || !TIPOS_ARQUIVO.includes(file.type)) {
                  setErro("Use PDF, PNG, JPG ou TXT de até 2 MB.");
                  return;
                }
                setErro("");
                setEnviando(true);
                try {
                  await enviarApi("/api/formacao/anexos/", {
                    chaveOperacao: novaChave(),
                    tipo,
                    ofertaId,
                    nome: file.name,
                    mime: file.type,
                    conteudo: await lerBase64(file),
                  });
                  recarregar();
                } catch (x) {
                  setErro(x instanceof Error ? x.message : "Não foi possível anexar agora.");
                } finally {
                  setEnviando(false);
                }
              }}
            />
          </label>
        ) : (
          <p className="callout neutral">Grave o registro antes de anexar o arquivo.</p>
        ))}
      {erro && <p className="callout warning">{erro}</p>}
    </div>
  );
}
