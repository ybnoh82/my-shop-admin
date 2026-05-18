import { BrandForm } from "../_components/brand-form";

export default function NewBrandPage() {
  return (
    <div className="mx-auto w-full max-w-2xl p-6">
      <header className="mb-6">
        <h1 className="font-semibold text-2xl">브랜드 등록</h1>
      </header>
      <BrandForm
        mode="create"
        defaultValues={{
          name: "",
          slug: "",
          logoUrl: "",
          description: "",
          isActive: true,
          sortOrder: 0,
        }}
      />
    </div>
  );
}
