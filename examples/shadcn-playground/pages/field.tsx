// Field, Input, Textarea, InputGroup, and InputOTP showcase page.
import { signal, View } from "nsh";
import {
  Badge,
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
  Icon,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  InputOTP,
  Text,
  Textarea,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

function FieldShowcase() {
  const host = signal("linux-box");
  const email = signal("sam@example.com");
  const domain = signal("acme");
  const notes = signal("Release notes for ~/code/app.");
  const commandNote = signal("Ship build to linux-box");
  const otp = signal("2481");
  const otpCompleted = signal("");

  const emailInvalid = () => !email().includes("@");

  return (
    <View class="gap-6">
      <Section title="FIELD GROUP & VALIDATION">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="pg-host" text="Target host" />
            <Input
              id="pg-host"
              testID="showcase:field:host"
              value={host()}
              onValueChange={(e) => host.set(e.value)}
            />
            <FieldDescription>Machine executing acme jobs in ~/code/app.</FieldDescription>
          </Field>

          <Field invalid={emailInvalid()}>
            <FieldLabel htmlFor="pg-email" text="Contact email" />
            <Input
              id="pg-email"
              testID="showcase:field:email"
              invalid={emailInvalid()}
              value={email()}
              onValueChange={(e) => email.set(e.value)}
            />
            <FieldDescription>Remove @ to preview live FieldError feedback.</FieldDescription>
            <FieldError
              errors={emailInvalid() ? [{ message: "Enter a valid example.com email." }] : []}
            />
          </Field>

          <FieldSeparator>Notes</FieldSeparator>

          <Field>
            <FieldLabel htmlFor="pg-notes" text="Release summary" />
            <Textarea
              id="pg-notes"
              testID="showcase:field:notes"
              placeholder="Summarize acme changes..."
              value={notes()}
              onChange={(e) => notes.set(e.value)}
            />
          </Field>
        </FieldGroup>
      </Section>

      <Section title="INPUT GROUP">
        <View class="gap-3">
          <InputGroup>
            <InputGroupAddon align="inline-start">
              <InputGroupText>https://</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              testID="showcase:field:subdomain"
              value={domain()}
              onValueChange={(e) => domain.set(e.value)}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>.example.com</InputGroupText>
            </InputGroupAddon>
          </InputGroup>

          <InputGroup>
            <InputGroupTextarea
              value={commandNote()}
              placeholder="Write a deploy note..."
              onChange={(e) => commandNote.set(e.value)}
            />
            <InputGroupAddon align="block-end">
              <InputGroupText>{`${commandNote().length} chars`}</InputGroupText>
              <InputGroupButton
                variant="secondary"
                size="xs"
                onPress={() => commandNote.set("")}
              >
                <Icon name="Cancel01" />
                Clear
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </View>
      </Section>

      <Section title="INPUT OTP">
        <View class="gap-2">
          <InputOTP
            testID="showcase:field:otp"
            length={6}
            groups={2}
            value={otp()}
            accessibilityLabel="Verification code"
            onChange={(e) => otp.set(e.value)}
            onComplete={(e) => otpCompleted.set(e.value)}
          />
          <Row>
            <Badge variant="outline">{`Code: ${otp() || "(empty)"}`}</Badge>
            <Text size="xs" tone="muted">
              {otpCompleted()
                ? `Completed: ${otpCompleted()}`
                : "Enter 6 digits to trigger onComplete."}
            </Text>
          </Row>
        </View>
      </Section>
    </View>
  );
}

export const fieldPage: ShowcasePage = {
  id: "field",
  title: "Field & Inputs",
  group: "forms",
  description: "FieldGroup, labels, validation errors, Input, Textarea, InputGroup, and InputOTP.",
  keywords: ["field", "input", "textarea", "inputgroup", "otp", "inputotp", "form", "validation"],
  render: () => <FieldShowcase />,
};
