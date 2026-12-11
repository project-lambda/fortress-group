import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import NewsForm from "@/components/admin/news/NewsForm";

export const metadata: Metadata = { title: "New news item" };

export default function Page() {
  return (
    <Suspense>
      <Loader />
    </Suspense>
  );
}

// Today's date is request-time data, so it is read behind Suspense after connection().
async function Loader() {
  await connection();
  return <NewsForm item={null} defaultDate={new Date().toISOString().slice(0, 10)} />;
}
