# Hypertube — Claude Code Guidelines

## Naming Conventions

### Event Handler Functions

All event handler callbacks (onClick, onChange, onSubmit, onKeyDown, etc.) must be named with the `handle` prefix, followed by the event type, followed by what the function does.

**Pattern:** `handle[EventType][WhatItDoes]`

```tsx
// ✅ Correct
const handleClickSubmit = () => { ... }
const handleChangeUsername = (e) => { ... }
const handleSubmitLoginForm = (e) => { ... }
const handleKeyDownSearch = (e) => { ... }

// ❌ Wrong
const onSubmit = () => { ... }
const submitForm = () => { ... }
const onChange = (e) => { ... }
const clickHandler = () => { ... }
```

This applies to all components — React, plain JS/TS, and inline handlers passed as props.
