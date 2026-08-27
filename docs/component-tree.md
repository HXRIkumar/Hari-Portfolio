# Component Tree

Full hierarchy with responsibility, props sketch, and server/client designation.
`S` = React Server Component, `C` = Client Component, `C★` = client island that must
persist across navigation.

Conventions: components are typed (no `any`); props interfaces live next to the component;
shared types in `src/types`. "Dumb" presentational components are server by default.

---

## Top level

```
RootLayout (S)                          app/layout.tsx — fonts, metadata, providers shell
├─ Providers (C)                        Lenis + reduced-motion + theme + store hydration
├─ A11ySkipLinks (S)                    "Skip to content", "Skip the animation"
├─ SceneRoot (C, dynamic, ssr:false)    the WebGL layer — mounts lazy (viewport/idle)
│   └─ <Suspense fallback={ScenePoster}>
│       └─ Canvas (C)
│           └─ ExperienceScene (C)
├─ {children}  (S)                      routed page content (the real, crawlable workspace)
├─ Workspace (C)                        the "OS" chrome that enhances the routed content
├─ AssistantRoot (C★)                   "Ask Hari AI" — never unmounts
└─ ScrollProgressRail (C)               thin a11y-friendly progress indicator
```

`SceneRoot` and `Workspace` overlay the routed `{children}`. If JS/WebGL is off, `{children}`
alone is a complete, styled, navigable site.

---

## 1. The WebGL layer (`SceneRoot` → `ExperienceScene`)

```
ExperienceScene (C)                     orchestrates the cinematic; owns the timeline
├─ CameraRig (C)                        PerspectiveCamera + useFrame lerp to target refs
├─ Lighting (C)                         key/fill/rim + env; "screen glow" light tied to power
├─ Environment (C)                      drei <Environment> (compressed HDRI or lightformers)
├─ <Suspense fallback={null}>
│   └─ Macbook (C, forwardRef)          the model + hinge pivot + screen surface (see §refs)
│       ├─ BaseSubtree (C)              node 70 — static base meshes (from gltfjsx output)
│       └─ LidPivot (C)                 hinge-repivot group; rotates with scroll
│           ├─ LidSubtree (C)           node 102 — lid/bezel/glass/camera/logo
│           ├─ ScreenSurface (C)        OUR emissive plane; emissiveIntensity = power
│           └─ ScreenStage (C)          host for on-screen DOM during the cinematic
│               └─ <Html transform>     boot sequence ONLY (then handoff to DOM Workspace)
│                   └─ BootSequence (C) "Initializing Workspace…" lines
├─ ContactShadows / AccumulativeShadows (C)   grounded soft shadow
└─ ScenePerfGuard (C)                   drei <PerformanceMonitor>; downgrades quality / pauses
```

**`Macbook` ref API** (`MacbookHandle`, see `3d-model-analysis.md` §8c):
`setLid(t)`, `setScreenPower(t)`, `group`. Driven imperatively by the scroll timeline.

`ScenePoster` (S) — static `<img>`/poster shown while WebGL loads or as the mobile/no-WebGL
fallback. Pre-rendered open-laptop hero. Zero Three.js.

---

## 2. Landing (above the workspace, pure DOM)

```
LandingHero (S)                         app/(site)/page.tsx hero block — SSG, fast LCP
├─ Wordmark (S)                         "HARI K" — display type
├─ RoleSwitcher (C)                     rotating roles, crossfade (NOT typewriter)
│     props: { roles: string[]; intervalMs?: number }
├─ Tagline (S)                          "Building intelligent systems…"
└─ HeroActions (S)                      <CTA> Explore Projects · <CTA> Download Resume
ScrollCue (C)                           subtle "scroll to boot" affordance
```

`RoleSwitcher` is the only client island in the hero; everything else is server-rendered
text so the most important content paints instantly and is fully crawlable.

---

## 3. The Workspace (the OS)

```
Workspace (C)                           frame/chrome around the active section
├─ WorkspaceChrome (C)                  menubar/dock metaphor; reflects active route
│   ├─ OSMenuBar (C)                    section switcher (real <Link>s, soft-nav)
│   └─ WindowFrame (C)                  titlebar + traffic lights (visual only)
├─ SectionViewport (C)                  animates section transitions (Framer Motion)
│   └─ {active section, see §4}
└─ WorkspaceA11yRegion (C)              aria-live announcing section changes
```

`Workspace` *enhances* routed content. Each section below is rendered by its route as a
Server Component for SSG/SEO, then hydrated and re-parented into the OS chrome on the client.
The same component is used in both contexts.

---

## 4. Sections (each is also a real route)

Each section: `S` for content/data, small `C` islands for interaction.

```
About (S)                               /  (#about) — timeline-driven, card storytelling
├─ AboutIntro (S)
├─ FocusAreas (S)                       cards: AI/ML, product, systems
├─ InterestsStrip (S)
└─ MiniTimeline (C)                     scroll-reveal of milestones (FM)

ProjectsIndex (S)                       /work — grid of case-study cards
└─ ProjectCard (S)  ×N                  props: { project: Project }

ProjectCaseStudy (S)                    /work/[slug] — full case study
├─ CaseHero (S)                         title, role, year, stack chips
├─ ProblemSolution (S)
├─ ArchitectureDiagram (S)              SVG/Next-Image diagram (placeholder-marked)
├─ ChallengeSolutionList (S)
├─ Gallery (C)                          screenshots, lightbox (placeholder-marked)
├─ Outcomes (S)                         metrics/results
└─ TechStackList (S)
   projects: Talbotiq PMS · Apollo Tyres CAD Tool · Smart Resume AI · ML Projects

Research (S)                            /research — learning journey, experiments, papers
├─ ResearchTimeline (C)
├─ ExperimentCard (S) ×N
└─ PaperRef (S) ×N

Resume (S + C)                          /resume — interactive + PDF download
├─ ResumeHeader (S)
├─ ResumeSection (S) ×N                 education, experience, internships, certs, skills
├─ SkillsMatrix (C)                     filter/group interaction
└─ DownloadResumeButton (S)            <a href="/hari-k-resume.pdf" download>

Experience (S)                          /experience — roles & internships (timeline)
└─ RoleEntry (S) ×N

Contact (S)                             /contact — premium closing section
├─ ContactLinks (S)                     Email · GitHub · LinkedIn · Resume
└─ ContactCTA (S)

GitHubPanel (C)                         activity/repos/commits — reads GitHubSource
├─ RepoCard (S) ×N
├─ ActivityFeed (C)
└─ ContributionStrip (C)
```

---

## 5. Journey Timeline (below the MacBook section)

```
JourneyTimeline (C)                     scroll-driven storytelling, 2023→2026
└─ TimelineStage (C) ×4                 props: { year; title; body; visual }
   2023 Learning Foundations · 2024 ML Projects ·
   2025 Hackathons & Product Building · 2026 Talbotiq, Apollo Tyres, Advanced AI
```

Scroll reveals via ScrollTrigger; reduced-motion → static stacked cards.

---

## 6. AI Assistant (persistent)

```
AssistantRoot (C★)                      portal'd to <body>; survives all navigation
├─ AssistantLauncher (C)                desktop: bottom-right FAB · mobile: floating widget
├─ AssistantPanel (C)                   chat surface (FM open/close)
│   ├─ MessageList (C)                  role=log, aria-live=polite
│   │   └─ MessageBubble (C) ×N
│   ├─ ToolCallChip (C)                 "Opening Apollo Tyres…" (renders navigate intents)
│   ├─ TypingIndicator (C)              status === 'thinking'/'streaming'
│   └─ Composer (C)                     textarea + send; keyboard-first
└─ uses: useAssistantStore + ChatProvider (mock) + tool dispatcher → useWorkspaceStore
```

Tool calls validated (Zod) before dispatch. Navigation tool → soft-nav + camera nudge.

---

## 7. Shared / primitives (`src/components/ui`)

shadcn/ui used **sparingly** as accessible primitives, restyled to our system — it does
not dictate the visual identity.

| Component | Server/Client | Use |
|---|---|---|
| `Button` / `CTA` | S | links & actions |
| `Dialog` / `Sheet` | C | lightbox, mobile assistant |
| `Tooltip` | C | chrome hints |
| `ScrollArea` | C | message list, long content |
| `Chip` / `Tag` | S | tech stack, filters |
| `Card` | S | case studies, focus areas |
| `Badge` ("Placeholder") | S | marks placeholder assets clearly |
| `Reveal` | C | FM scroll-reveal wrapper (reduced-motion aware) |
| `VisuallyHidden` | S | SR-only text |

---

## 8. Provider/util tree

```
Providers (C)
├─ ReducedMotionProvider                reads prefers-reduced-motion → usePrefsStore
├─ LenisProvider                        smooth scroll + ScrollTrigger proxy wiring
├─ ThemeProvider                        (dark default; light optional)
└─ StoreHydrator                        hydrate persisted prefs
```

Stores (`src/stores`): `useSceneStore`, `useWorkspaceStore`, `useAssistantStore`,
`usePrefsStore` (see `architecture.md` §3).

---

## 9. Server/client census (guardrail)

Keep client components at the leaves. A page tree should be mostly `S` with small `C`
islands. If a section turns fully client, that's a smell — push interactivity down to the
specific island that needs it. The Canvas subtree is the only large client region, and it
is dynamically imported with `ssr: false`.
