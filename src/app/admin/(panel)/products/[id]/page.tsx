import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "Edit product" };

// /admin/products/new creates; any other id edits.
export default async function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  const { id } = await props.params;
  return <ProductForm id={id === "new" ? null : id} />;
}
