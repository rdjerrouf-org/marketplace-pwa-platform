# .claude/ - AI Assistant Context Files

This folder contains context files optimized for AI assistant (Claude) work on the Marketplace PWA Platform project.

**→ For human-readable project documentation, see [../docs/README.md](../docs/README.md)**

---

## 📋 Files Overview

### 🎯 Primary Reference

**[CLAUDE.md](./CLAUDE.md)** - MAIN CONTEXT FILE
- Complete project overview designed for Claude AI
- Tech stack, architecture, current status
- Security measures and database schema
- Start here for full project context

### 📊 Status & Phases

**[current-phase.md](./current-phase.md)** - What we're working on NOW
- Current development focus (February 2025 timeline)
- What's blocked (Chargily account)
- Immediate action items

**[next-phase.md](./next-phase.md)** - What's planned next
- Phase 6-12 roadmap (high level)
- Feature overview for upcoming work
- Long-term project timeline

### 🛠️ Technical Reference

**[architecture.md](./architecture.md)** - System design
- Multi-tenant architecture explanation
- Data flow diagrams
- RLS security model
- Component structure

**[tech-stack.md](./tech-stack.md)** - Technology choices
- Frontend: Next.js 15, React 19, TypeScript, Tailwind
- Backend: Supabase, PostgreSQL, Edge Functions
- Services: Chargily, Resend, Vercel
- Why each technology was chosen

**[security.md](./security.md)** - Security model
- RLS (Row-Level Security) policies
- HMAC-SHA256 webhook signatures
- AES-256-GCM encryption
- Multi-tenant isolation strategy

**[supabase-setup.md](./supabase-setup.md)** - Database setup
- Local Supabase development
- Database initialization
- Table creation
- Migration procedures

### 📖 Development Guides

**[quick-start.md](./quick-start.md)** - Getting started
- Local dev environment setup
- Running the project
- Testing procedures
- Common commands

**[conventions.md](./conventions.md)** - Code standards
- Naming conventions
- File structure
- Component patterns
- Development guidelines

**[project-context.md](./project-context.md)** - Project knowledge
- Business context
- Key features explained
- Problem-solving approaches
- Design decisions

### 📝 Session Records

**[session-summary.md](./session-summary.md)** - Work log
- Recent session notes
- What was accomplished
- Current blockers
- Session context

---

## 🔄 Relationship to Main Docs

| .claude/ File | Main Docs Equivalent |
|--------------|----------------------|
| CLAUDE.md | [PROJECT_STATUS.md](../docs/PROJECT_STATUS.md) |
| current-phase.md | [PROJECT_STATUS.md - Phases 1-5](../docs/PROJECT_STATUS.md) |
| next-phase.md | [PROJECT_STATUS.md - Phases 6-12](../docs/PROJECT_STATUS.md) |
| architecture.md | [DATABASE_SCHEMA.md](../docs/DATABASE_SCHEMA.md) |
| security.md | [CHARGILY.md](../docs/CHARGILY.md) + [PROJECT_STATUS.md](../docs/PROJECT_STATUS.md) |
| tech-stack.md | [PROJECT_STATUS.md](../docs/PROJECT_STATUS.md) |
| supabase-setup.md | [LOCAL_TESTING_GUIDE.md](../docs/LOCAL_TESTING_GUIDE.md) |
| quick-start.md | [LOCAL_TESTING_GUIDE.md](../docs/LOCAL_TESTING_GUIDE.md) |

---

## 📂 Special Folders

### `prompts/`
Prompt templates for Claude AI work:
- Feature implementation prompts
- Code review prompts
- Documentation prompts
- Debugging prompts

### `templates/`
Code templates and boilerplate:
- Component templates
- API route templates
- Database function templates
- Test templates

### `settings.local.json`
Local configuration for Claude work:
- AI model preferences
- Output formatting
- Code style settings
- Context preferences

---

## 👨‍💻 How to Use This Folder

### For Claude AI (Code Work)
1. Always start with [CLAUDE.md](./CLAUDE.md)
2. Reference [architecture.md](./architecture.md) for design questions
3. Check [security.md](./security.md) for security concerns
4. Use [conventions.md](./conventions.md) for code style
5. See [current-phase.md](./current-phase.md) for context on what's being worked on

### For Human Developers
→ Use the main [../docs/](../docs/) folder instead:
- Read [../docs/README.md](../docs/README.md) for navigation
- See [../docs/PROJECT_STATUS.md](../docs/PROJECT_STATUS.md) for project status
- Check [../docs/DATABASE_SCHEMA.md](../docs/DATABASE_SCHEMA.md) for database design
- Follow [../docs/LOCAL_TESTING_GUIDE.md](../docs/LOCAL_TESTING_GUIDE.md) for testing

### For Ongoing Sessions
- Update [current-phase.md](./current-phase.md) with new blockers/progress
- Add brief notes to [session-summary.md](./session-summary.md)
- These files help Claude stay in context across sessions

---

## ⚡ Quick Reference

**"I need to understand the project quickly"**
→ Read [CLAUDE.md](./CLAUDE.md)

**"I need to know what features exist"**
→ Read [../docs/PROJECT_STATUS.md](../docs/PROJECT_STATUS.md)

**"I need to understand the database"**
→ Read [../docs/DATABASE_SCHEMA.md](../docs/DATABASE_SCHEMA.md)

**"I need to set up my dev environment"**
→ Read [quick-start.md](./quick-start.md)

**"I need to understand RLS and security"**
→ Read [security.md](./security.md)

**"I need to understand the payment system"**
→ Read [../docs/CHARGILY.md](../docs/CHARGILY.md)

**"I need to know what we're working on now"**
→ Read [current-phase.md](./current-phase.md)

---

## 📌 Keep These Files Updated

**Frequently Update:**
- [current-phase.md](./current-phase.md) - Update when status changes
- [session-summary.md](./session-summary.md) - Update after each session

**Occasionally Update:**
- [next-phase.md](./next-phase.md) - Update when roadmap changes
- [project-context.md](./project-context.md) - Update when business context changes

**Rarely Update:**
- [architecture.md](./architecture.md) - Only when system design changes
- [security.md](./security.md) - Only when security measures change
- [conventions.md](./conventions.md) - Only when standards change
- [CLAUDE.md](./CLAUDE.md) - Sync periodically with PROJECT_STATUS.md

---

*Last updated: December 22, 2025*
