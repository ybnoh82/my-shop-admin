import { CategoryForm } from "../_components/category-form";

export default function NewCategoryPage() {
  return (
    <div className="mx-auto w-full max-w-2xl p-6">
      <header className="mb-6">
        <h1 className="font-semibold text-2xl">카테고리 등록</h1>
      </header>
      <CategoryForm
        mode="create"
        defaultValues={{
          parentId: "",
          name: "",
          slug: "",
          isActive: true,
          sortOrder: 0,
        }}
      />
    </div>
  );
}
