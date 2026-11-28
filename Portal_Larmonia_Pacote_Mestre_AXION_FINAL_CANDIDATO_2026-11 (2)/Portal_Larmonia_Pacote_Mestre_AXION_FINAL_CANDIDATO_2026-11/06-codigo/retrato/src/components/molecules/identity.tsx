"use client";
import type { Person } from "@/domain/models";
import { usePortal } from "@/infrastructure/portal-provider";
import { currentTeacher } from "@/domain/people";
/** Identificação da Jornada. O professor é o titular atual (fonte única). */
export function Identity({ person }: { person: Person }) {
  const { state } = usePortal();
  const teacher =
    currentTeacher(state, person) || "Professor não informado nesta base";
  return (
    <div className="identity">
      <span className="avatar" aria-hidden>
        {person.name
          .split(" ")
          .slice(0, 2)
          .map((x) => x[0])
          .join("")}
      </span>
      <div>
        <h2>{person.name}</h2>
        <p>
          {person.instrument} · {person.nucleus}
        </p>
        <small>
          {person.age}
          {" anos · " + teacher}
        </small>
      </div>
    </div>
  );
}
