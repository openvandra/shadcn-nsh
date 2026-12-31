// Form Controls showcase page (Checkbox, Switch, RadioGroup, Slider, NumberInput).
import { signal, View } from "nsh";
import {
  Badge,
  Checkbox,
  Label,
  NumberInput,
  RadioGroup,
  RadioGroupItem,
  Slider,
  Switch,
  Text,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

function FormControlsShowcase() {
  const autoDeploy = signal(true);
  const strictAudit = signal(false);
  const liveTelemetry = signal(true);
  const channel = signal("stable");
  const cpuBudget = signal<number[]>([60]);
  const windowRange = signal<number[]>([20, 80]);
  const replicas = signal<number | null>(3);

  return (
    <View class="gap-6">
      <Section title="CHECKBOX & SWITCH">
        <View class="gap-3">
          <Row>
            <Checkbox
              id="fc-auto-deploy"
              testID="showcase:fc:checkbox"
              checked={autoDeploy()}
              onCheckedChange={(e) => autoDeploy.set(e.checked)}
            />
            <Label htmlFor="fc-auto-deploy" text="Auto-deploy ~/code/app on tag" />
          </Row>

          <Row>
            <Checkbox
              id="fc-strict-audit"
              checked={strictAudit()}
              indeterminate={!strictAudit()}
              onCheckedChange={(e) => strictAudit.set(e.checked)}
            />
            <Label htmlFor="fc-strict-audit" text="Require strict theme audit" />
          </Row>

          <Row>
            <Switch
              id="fc-telemetry"
              testID="showcase:fc:switch"
              checked={liveTelemetry()}
              onCheckedChange={(e) => liveTelemetry.set(e.checked)}
            />
            <Label htmlFor="fc-telemetry" text="Stream linux-box metrics" />
            <Badge variant="outline">
              {`Auto: ${autoDeploy() ? "on" : "off"} · Metrics: ${liveTelemetry() ? "on" : "off"}`}
            </Badge>
          </Row>
        </View>
      </Section>

      <Section title="RADIO GROUP">
        <View class="gap-2">
          <RadioGroup
            accessibilityLabel="Release channel"
            value={channel()}
            onValueChange={(e) => channel.set(e.value)}
          >
            <Row>
              <RadioGroupItem id="fc-ch-stable" value="stable" />
              <Label htmlFor="fc-ch-stable" text="Stable (example.com)" />
            </Row>
            <Row>
              <RadioGroupItem id="fc-ch-beta" value="beta" />
              <Label htmlFor="fc-ch-beta" text="Beta (linux-box)" />
            </Row>
            <Row>
              <RadioGroupItem id="fc-ch-nightly" value="nightly" disabled />
              <Label htmlFor="fc-ch-nightly" text="Nightly (disabled)" />
            </Row>
          </RadioGroup>
          <Text size="xs" tone="muted">{`Selected channel: ${channel()}`}</Text>
        </View>
      </Section>

      <Section title="SLIDER (SINGLE & RANGE)">
        <View class="gap-4">
          <View class="gap-2">
            <Row>
              <Text size="sm">CPU budget</Text>
              <Badge variant="secondary">{`${cpuBudget()[0] ?? 0}%`}</Badge>
            </Row>
            <Slider
              accessibilityLabel="CPU budget"
              min={0}
              max={100}
              step={5}
              value={cpuBudget()}
              onValueChange={(e) => cpuBudget.set(e.value)}
            />
          </View>

          <View class="gap-2">
            <Row>
              <Text size="sm">Rollout window</Text>
              <Badge variant="outline">{`${windowRange()[0] ?? 0}% – ${windowRange()[1] ?? 100}%`}</Badge>
            </Row>
            <Slider
              accessibilityLabel="Rollout end"
              startAccessibilityLabel="Rollout start"
              min={0}
              max={100}
              step={5}
              value={windowRange()}
              onValueChange={(e) => windowRange.set(e.value)}
            />
          </View>
        </View>
      </Section>

      <Section title="NUMBER INPUT">
        <View class="gap-2 max-w-xs">
          <Label htmlFor="fc-replicas" text="Worker replicas" />
          <NumberInput
            id="fc-replicas"
            testID="showcase:fc:replicas"
            value={replicas()}
            min={1}
            max={16}
            step={1}
            onChange={(e) => replicas.set(e.value)}
          />
          <Text size="xs" tone="muted">
            {`Allocated replicas for acme: ${replicas() ?? 0}`}
          </Text>
        </View>
      </Section>
    </View>
  );
}

export const formControlsPage: ShowcasePage = {
  id: "form-controls",
  title: "Form Controls",
  group: "forms",
  description: "Checkbox, Switch, RadioGroup, single/range Slider, and stepper NumberInput.",
  keywords: ["checkbox", "switch", "radio", "radiogroup", "slider", "number", "numberinput", "stepper"],
  render: () => <FormControlsShowcase />,
};
