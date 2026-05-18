import { ProductForm } from "../_components/product-form";

export default function NewProductPage() {
  return (
    <div className="mx-auto w-full max-w-4xl p-6">
      <header className="mb-6">
        <h1 className="font-semibold text-2xl">상품 등록</h1>
      </header>
      <ProductForm
        mode="create"
        defaultValues={{
          brandId: "",
          name: "",
          slug: "",
          description: "",
          status: "draft",
          basePrice: 0,
          stock: 0,
          isFeatured: false,
          categoryIds: [],
          images: [],
          optionGroups: [],
          variants: [],
        }}
      />
    </div>
  );
}
