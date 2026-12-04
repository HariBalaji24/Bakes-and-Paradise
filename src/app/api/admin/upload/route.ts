import { NextResponse } from "next/server";
import { requireAdmin } from "@/auth";
import { ApiError, route } from "@/lib/api";
import { uploadImage } from "@/lib/upload";

export const POST = route(async (req) => {
  await requireAdmin();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Choose an image to upload", "NO_FILE");
  const url = await uploadImage(file, "products");
  return NextResponse.json({ url }, { status: 201 });
});
