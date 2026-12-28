import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "vendor",
              test: /[\\/]node_modules[\\/]/,
            },
            {
              name: "vocab-patterns",
              test: /patterns\.json/,
            },
            {
              name: "vocab-data",
              test: /(wordData|wordBank|oxfordFocus|cambridgeUsage|functionRoles|senseContrast|geography|usageRepairs|foundationWords|academicPairs|bookCombinations|confusable)/,
            },
            {
              name: "grammar-data",
              test: /(grammar\.txt|extendedGrammar\.txt|transfer\.txt|extendedTransfer\.txt|forms\.ts|TranslationLab|Grammar\.tsx)/,
            },
            {
              name: "mock-data",
              test: /(listening\.txt|reading\.ts|edition\.ts|readingChoices\.txt|mockReplies|detailListening\.txt|contexts\.txt|timings\.json|Mock\.tsx|writingModels\.ts|mockWritingModels\.ts)/,
            },
          ],
        },
      },
    },
  },
});
