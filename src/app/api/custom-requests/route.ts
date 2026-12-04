import { NextResponse } from "next/server";
import { ApiError, route } from "@/lib/api";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { uploadImage } from "@/lib/upload";
import { customRequestSchema } from "@/lib/validators";
import { istDateString } from "@/lib/pricing";

// Multipart form: text fields + up to 3 "images".
export const POST = route(async (req) => {
  await rateLimit(req, "upload");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "Send the form as multipart/form-data", "BAD_FORM");
  }

  const fields = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const data = customRequestSchema.parse(fields);
  if (data.requiredDate < istDateString(new Date()))
    throw new ApiError(422, "Choose a date in the future", "BAD_DATE", { requiredDate: "Choose a date in the future" });

  const files = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > 3) throw new ApiError(400, "Upload up to 3 reference images", "TOO_MANY_FILES");
  const imageUrls = await Promise.all(files.map((f) => uploadImage(f, "custom-requests")));

  const created = await db.customRequest.create({
    data: {
      ...data,
      email: data.email ?? null,
      budget: data.budget !== undefined ? data.budget * 100 : null, // rupees -> paise
      requiredDate: new Date(`${data.requiredDate}T00:00:00Z`),
      imageUrls,
    },
    select: { id: true },
  });
  return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
});
