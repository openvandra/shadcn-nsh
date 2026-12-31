// Data display, feedback, navigation, layout, and Calendar showcase page.
// Covers: Table, Progress, Spinner, Skeleton, Breadcrumb, Pagination,
// AspectRatio, ScrollArea, ResizablePanelGroup/ResizablePanel, and Calendar.
import { signal, View } from "nsh";
import {
  AspectRatio,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Calendar,
  type CalendarValue,
  Pagination,
  Progress,
  ProgressLabel,
  ProgressValue,
  ResizablePanel,
  ResizablePanelGroup,
  ScrollArea,
  Skeleton,
  SkeletonGroup,
  Spinner,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Text,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

const DEPLOY_ROWS = [
  { id: "rel-101", host: "linux-box", owner: "sam", status: "Ready", duration: "18s" },
  { id: "rel-102", host: "edge.example.com", owner: "sam", status: "Queued", duration: "24s" },
  { id: "rel-103", host: "staging.example.com", owner: "acme", status: "Passed", duration: "15s" },
];

const LOG_LINES = [
  "[01] resolved shadcn-nsh from ../..",
  "[02] checked ~/code/app with zero warnings",
  "[03] verified light/dark tokens for acme",
  "[04] synced build manifest to linux-box",
  "[05] published preview at https://example.com/acme",
  "[06] confirmed calendar & native-module features",
  "[07] verified privacy scan clean for sam",
];

function formatCalendarValue(val: CalendarValue): string {
  if (!val) return "none";
  if (Array.isArray(val)) return `${val[0] ?? "?"} .. ${val[1] ?? "?"}`;
  return val;
}

function DataFeedbackShowcase() {
  const progress = signal(65);
  const currentPage = signal(2);
  const crumbTrail = signal("examples / shadcn-playground");
  const selectedDate = signal<CalendarValue>("2026-12-30");

  return (
    <View class="gap-6">
      <Section title="TABLE">
        <Table accessibilityLabel="Acme deployment table">
          <TableCaption>Recent acme builds from ~/code/app.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Release</TableHead>
              <TableHead>Host</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {DEPLOY_ROWS.map((row) => (
              <TableRow>
                <TableCell>
                  <Text size="xs" mono>
                    {row.id}
                  </Text>
                </TableCell>
                <TableCell>{row.host}</TableCell>
                <TableCell>{row.owner}</TableCell>
                <TableCell>
                  <Badge variant={row.status === "Passed" ? "success" : "secondary"}>
                    {row.status}
                  </Badge>
                </TableCell>
                <TableCell>{row.duration}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell>Total</TableCell>
              <TableCell>3 targets</TableCell>
              <TableCell>acme</TableCell>
              <TableCell>Healthy</TableCell>
              <TableCell>57s</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Section>

      <Section title="PROGRESS, SPINNER & SKELETON">
        <View class="gap-4">
          <View class="gap-2">
            <Progress value={progress()}>
              <ProgressLabel text="Bundle build progress" />
              <ProgressValue />
            </Progress>
            <Row>
              <Button
                variant="outline"
                size="xs"
                onPress={() => progress.set(Math.max(0, progress() - 15))}
              >
                -15%
              </Button>
              <Button
                variant="outline"
                size="xs"
                onPress={() => progress.set(Math.min(100, progress() + 15))}
              >
                +15%
              </Button>
              <Spinner />
              <Text size="xs" tone="muted">
                Syncing linux-box...
              </Text>
            </Row>
          </View>

          <SkeletonGroup label="Loading workspace summary">
            <View class="flex-row items-center gap-3">
              <Skeleton class="size-10 rounded-full" />
              <View class="flex-1 gap-2">
                <Skeleton class="h-3 w-48" />
                <Skeleton class="h-3 w-32" />
              </View>
            </View>
          </SkeletonGroup>
        </View>
      </Section>

      <Section title="BREADCRUMB & PAGINATION">
        <View class="gap-3">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink
                  pressable
                  onPress={() => crumbTrail.set("acme")}
                >
                  acme
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink
                  pressable
                  onPress={() => crumbTrail.set("acme / examples")}
                >
                  examples
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>shadcn-playground</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <Text size="xs" tone="muted">{`Path: ${crumbTrail()}`}</Text>

          <Pagination
            page={currentPage()}
            totalPages={8}
            onChange={(e) => currentPage.set(e.page)}
          />
          <Text size="xs" tone="muted" testID="showcase:data:page-readout">
            {`Page ${currentPage()} of 8`}
          </Text>
        </View>
      </Section>

      <Section title="ASPECT RATIO & SCROLL AREA">
        <View class="flex-row flex-wrap gap-4">
          <View class="w-56">
            <AspectRatio ratio={16 / 9}>
              <View class="size-full items-center justify-center rounded-lg border border-border bg-muted p-3">
                <Text size="xs" weight="medium">
                  16:9 Preview Frame
                </Text>
                <Text size="2xs" tone="muted">
                  example.com/acme
                </Text>
              </View>
            </AspectRatio>
          </View>

          <View class="flex-1 min-w-56 h-32 rounded-lg border border-border">
            <ScrollArea class="h-full p-3">
              <View class="gap-1.5">
                {LOG_LINES.map((line) => (
                  <Text size="xs" mono tone="muted">
                    {line}
                  </Text>
                ))}
              </View>
            </ScrollArea>
          </View>
        </View>
      </Section>

      <Section title="RESIZABLE PANELS">
        <View class="h-32 rounded-lg border border-border overflow-hidden">
          <ResizablePanelGroup orientation="horizontal" withHandle>
            <ResizablePanel defaultSizePercent={40} minSizePercent={25}>
              <View class="flex-1 items-center justify-center bg-muted p-3">
                <Text size="xs" weight="medium">
                  Navigation Pane
                </Text>
                <Text size="2xs" tone="muted">
                  ~/code/app
                </Text>
              </View>
            </ResizablePanel>
            <ResizablePanel defaultSizePercent={60} minSizePercent={30}>
              <View class="flex-1 items-center justify-center bg-card p-3">
                <Text size="xs" weight="medium">
                  Inspector Pane
                </Text>
                <Text size="2xs" tone="muted">
                  Drag handle to resize
                </Text>
              </View>
            </ResizablePanel>
          </ResizablePanelGroup>
        </View>
      </Section>

      <Section title="CALENDAR">
        <View class="gap-2">
          <Badge variant="outline" testID="showcase:calendar:value">
            {`Selected date: ${formatCalendarValue(selectedDate())}`}
          </Badge>
          <View class="self-start rounded-lg border border-border bg-card p-3">
            <Calendar
              testID="showcase:calendar"
              value={selectedDate()}
              onChange={(e) => selectedDate.set(e.value)}
            />
          </View>
        </View>
      </Section>
    </View>
  );
}

export const dataFeedbackPage: ShowcasePage = {
  id: "data-feedback",
  title: "Data & Feedback",
  group: "navigation-data",
  description:
    "Table, Progress, Spinner, Skeleton, Breadcrumb, Pagination, AspectRatio, ScrollArea, Resizable, and Calendar.",
  keywords: [
    "table",
    "progress",
    "spinner",
    "skeleton",
    "breadcrumb",
    "pagination",
    "aspectratio",
    "scrollarea",
    "resizable",
    "calendar",
    "date",
  ],
  render: () => <DataFeedbackShowcase />,
};
