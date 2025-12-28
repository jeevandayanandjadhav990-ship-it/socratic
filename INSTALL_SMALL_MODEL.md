# Install a Smaller Model for Low Memory Systems

Your system has **2.5 GiB** of available memory, but your current models require **4+ GiB**.

## Quick Fix: Install a Small Model

Run one of these commands in your terminal:

### Option 1: Phi-2 (Recommended - ~1.6 GB)
```bash
ollama pull phi-2
```

### Option 2: TinyLlama (~637 MB)
```bash
ollama pull tinyllama
```

### Option 3: Qwen2.5 1.5B (~1 GB)
```bash
ollama pull qwen2.5:1.5b
```

### Option 4: Gemma 2B (~1.4 GB)
```bash
ollama pull gemma:2b
```

## After Installation

1. Restart your backend server
2. The app will automatically use the smallest available model
3. Try generating questions again

## Verify Installation

Check installed models:
```bash
ollama list
```

The backend will automatically prefer smaller models (1.5b, 3b, phi, tiny) over larger ones (7b, 13b, mistral).

