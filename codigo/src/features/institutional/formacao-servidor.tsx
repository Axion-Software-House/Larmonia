"use client";
/**
 * F2 · Formação MIL lida e gravada no servidor (`/api/formacao/*`), desde
 * 11/12/2026. As telas F continuam lendo um mapa de registros com as mesmas
 * chaves do protótipo (`registrosComoRecords`); o formulário versionado
 * (`FormacaoForm`) tem a mesma composição do `SavedForm` e grava pelo
 * servidor, com versão esperada e chave de operação. Regras, permissões e
 * categoria D são do servidor (src/server/servicos/formacao.ts).
 */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { enviarApi, novaChave, useLeitura, type Leitura } from "@/infrastructure/api-portal";
import { RecordForm, type FormField, type Values } from "@/components/organisms/record-form";
import { Section } from "@/components/molecules/section";
import {
  EU,
  ofertaComoOffer,
  registrosComoRecords,
  versaoAtual,
  type DesenvolvimentoServidor,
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
  recarregar: () => void;
}

const Contexto = createContext<DadosFormacao>({
  offers: [],
  records: {},
  professores: [],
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
  montar: (d: T) => Omit<DadosFormacao, "recarregar" | "offers">;
  children: ReactNode;
}) {
  const valor = useMemo<DadosFormacao | undefined>(
    () =>
      leitura.dados
        ? {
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
      montar={(d) => ({ records: registrosComoRecords(d.registros, d.ofertas, () => EU), professores: [] })}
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

/**
 * No lugar do anexo do protótipo: anexos dependem da política de anexos
 * (VJ-15; ESC-49 segue POS-V1). A evidência é informada como referência.
 */
export function EvidenciaReferencia() {
  return (
    <p className="callout neutral">
      Anexos ainda não são guardados pelo Portal (política de anexos pendente). Informe a referência da evidência
      no campo do formulário.
    </p>
  );
}
