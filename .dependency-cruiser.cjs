{
  "forbidden": [
    {
      "name": "no-ai-in-equivalence-engine",
      "comment": "SAFETY RULE: The equivalence engine must NEVER import AI/LLM packages. Clinical equivalence is deterministic and rule-based.",
      "severity": "error",
      "from": {
        "path": "^packages/equivalence-engine"
      },
      "to": {
        "path": "^packages/ai|@google/generative-ai|langchain|@langchain|openai|anthropic"
      }
    },
    {
      "name": "no-cross-module-repository",
      "comment": "Modules must not import another module's repository layer directly.",
      "severity": "warn",
      "from": {
        "path": "^apps/(api|worker)/src/modules/([^/]+)/"
      },
      "to": {
        "path": "^apps/(api|worker)/src/modules/(?!\\2)[^/]+/repository"
      }
    }
  ]
}
