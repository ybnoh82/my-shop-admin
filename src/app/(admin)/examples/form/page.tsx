"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const formSchema = z.object({
  name: z
    .string()
    .min(2, "이름은 2자 이상 입력해주세요.")
    .max(30, "이름은 30자 이내로 입력해주세요."),
  email: z.email("올바른 이메일 형식이 아닙니다."),
  age: z
    .number({ message: "숫자를 입력해주세요." })
    .int("정수만 입력 가능합니다.")
    .min(1, "1 이상이어야 합니다.")
    .max(120, "120 이하여야 합니다."),
  role: z.enum(["admin", "manager", "member"], {
    message: "역할을 선택해주세요.",
  }),
  plan: z.enum(["free", "pro", "enterprise"], {
    message: "요금제를 선택해주세요.",
  }),
  bio: z.string().max(200, "소개는 200자 이내로 입력해주세요.").optional(),
  emails: z
    .array(z.object({ address: z.email("올바른 이메일 형식이 아닙니다.") }))
    .min(1, "최소 1개의 이메일을 추가해주세요.")
    .max(3, "최대 3개까지 추가할 수 있습니다."),
  marketing: z.boolean(),
  terms: z.literal(true, { message: "이용약관에 동의해야 합니다." }),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  name: "",
  email: "",
  age: 0,
  role: "member",
  plan: "free",
  bio: "",
  emails: [{ address: "" }],
  marketing: false,
  terms: false as unknown as true,
};

export default function FormExamplePage() {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
    mode: "onChange",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "emails",
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await new Promise((r) => setTimeout(r, 600));
    toast.success("폼이 정상적으로 제출되었습니다.", {
      description: (
        <pre className="mt-2 max-w-full overflow-auto rounded bg-muted p-2 text-xs">
          {JSON.stringify(values, null, 2)}
        </pre>
      ),
    });
  });

  return (
    <div className="mx-auto w-full max-w-2xl py-8">
      <header className="mb-6">
        <h1 className="font-semibold text-2xl">Form Example</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          shadcn Field + react-hook-form + zod 조합 예시입니다. 모든 필드는{" "}
          <code className="text-xs">Controller</code>로 연결하며,{" "}
          <code className="text-xs">fieldState</code>로 invalid 상태와 에러를
          전달합니다.
        </p>
      </header>

      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          {/* 텍스트 input — Controller + {...field} 스프레드 */}
          <Controller
            name="name"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>이름</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  placeholder="홍길동"
                  autoComplete="off"
                  aria-invalid={fieldState.invalid}
                />
                <FieldDescription>
                  관리자에게 표시되는 이름입니다.
                </FieldDescription>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>이메일</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="off"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* 숫자 input — value/onChange를 직접 매핑해 number 변환 */}
          <Controller
            name="age"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>나이</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={Number.isFinite(field.value) ? field.value : ""}
                  onChange={(e) => {
                    const v = e.target.valueAsNumber;
                    field.onChange(Number.isNaN(v) ? 0 : v);
                  }}
                  type="number"
                  inputMode="numeric"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* Select */}
          <Controller
            name="role"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>역할</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    className="w-full"
                  >
                    <SelectValue placeholder="역할을 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">관리자</SelectItem>
                    <SelectItem value="manager">매니저</SelectItem>
                    <SelectItem value="member">일반 회원</SelectItem>
                  </SelectContent>
                </Select>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* RadioGroup — FieldSet으로 그룹화 */}
          <Controller
            name="plan"
            control={form.control}
            render={({ field, fieldState }) => (
              <FieldSet>
                <FieldLegend>요금제</FieldLegend>
                <FieldDescription>이용할 요금제를 선택하세요.</FieldDescription>
                <RadioGroup
                  value={field.value}
                  onValueChange={field.onChange}
                  className="gap-3"
                >
                  <Field orientation="horizontal">
                    <RadioGroupItem value="free" id="plan-free" />
                    <FieldLabel htmlFor="plan-free">Free</FieldLabel>
                  </Field>
                  <Field orientation="horizontal">
                    <RadioGroupItem value="pro" id="plan-pro" />
                    <FieldLabel htmlFor="plan-pro">Pro</FieldLabel>
                  </Field>
                  <Field orientation="horizontal">
                    <RadioGroupItem value="enterprise" id="plan-enterprise" />
                    <FieldLabel htmlFor="plan-enterprise">
                      Enterprise
                    </FieldLabel>
                  </Field>
                </RadioGroup>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </FieldSet>
            )}
          />

          {/* Textarea */}
          <Controller
            name="bio"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>소개 (선택)</FieldLabel>
                <Textarea
                  {...field}
                  id={field.name}
                  rows={4}
                  placeholder="간단한 자기소개를 입력하세요."
                  aria-invalid={fieldState.invalid}
                />
                <FieldDescription>
                  최대 200자까지 입력 가능합니다.
                </FieldDescription>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* useFieldArray — 동적 이메일 목록 */}
          <FieldSet>
            <FieldLegend>추가 이메일</FieldLegend>
            <FieldDescription>
              연락받을 이메일을 1~3개 등록할 수 있습니다.
            </FieldDescription>
            {fields.map((item, index) => (
              <Controller
                key={item.id}
                name={`emails.${index}.address`}
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field
                    orientation="horizontal"
                    data-invalid={fieldState.invalid}
                  >
                    <Input
                      {...field}
                      type="email"
                      placeholder="you@example.com"
                      aria-invalid={fieldState.invalid}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      disabled={fields.length <= 1}
                      aria-label="이메일 삭제"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => append({ address: "" })}
              disabled={fields.length >= 3}
            >
              <Plus className="size-4" />
              이메일 추가
            </Button>
            {form.formState.errors.emails?.root && (
              <FieldError errors={[form.formState.errors.emails.root]} />
            )}
          </FieldSet>

          {/* Switch */}
          <Controller
            name="marketing"
            control={form.control}
            render={({ field }) => (
              <Field orientation="horizontal">
                <Switch
                  id={field.name}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
                <FieldLabel htmlFor={field.name}>마케팅 정보 수신</FieldLabel>
              </Field>
            )}
          />

          {/* Checkbox — boolean 값 변환 주의 */}
          <Controller
            name="terms"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <Field orientation="horizontal">
                  <Checkbox
                    id={field.name}
                    checked={field.value}
                    onCheckedChange={(checked) =>
                      field.onChange(checked === true)
                    }
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldLabel htmlFor={field.name}>
                    이용약관에 동의합니다. (필수)
                  </FieldLabel>
                </Field>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Field orientation="horizontal" className="justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => form.reset(defaultValues)}
              disabled={form.formState.isSubmitting}
            >
              초기화
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "제출 중..." : "제출"}
            </Button>
          </Field>
        </FieldGroup>
      </form>
    </div>
  );
}
