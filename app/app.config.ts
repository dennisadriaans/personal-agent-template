export default defineAppConfig({
  site: {
    name: "V",
    title: "V",
    description:
      "Your personal AI agent. Chat on the web, Slack, or iMessage — query Linear and pick up where you left off.",
    tagline: "Powered by Eve",
    author: "Hugo Richard",
    repo: "https://github.com/vercel-labs/personal-agent-template",
    ogImage: "/og.png",
    twitter: "@hugorcd",
  },
  ui: {
    colors: {
      primary: "neutral",
      neutral: "neutral",
    },
    button: {
      slots: {
        base: "active:translate-y-px transition-transform duration-200",
      },
      defaultVariants: {
        size: "sm",
      },
    },
  },
});
