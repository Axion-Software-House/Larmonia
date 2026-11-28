import { notFound } from "next/navigation";
export default function QA() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main
      style={{
        padding: 20,
        display: "flex",
        gap: 20,
        alignItems: "flex-start",
      }}
    >
      <section>
        <h1>Celular · 390 px</h1>
        <iframe
          title="Portal no celular"
          src="/nova/"
          width="390"
          height="844"
          style={{ border: "1px solid #ccc" }}
        />
      </section>
      <section>
        <h1>Tablet · 768 px</h1>
        <iframe
          title="Portal no tablet"
          src="/nova/"
          width="768"
          height="1024"
          style={{ border: "1px solid #ccc" }}
        />
      </section>
    </main>
  );
}
