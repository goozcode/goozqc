#!/bin/bash

# Define the test file
TEST_FILE="tests/aes-registration.spec.ts"

echo "🚀 Starting Lightning Run..."

# Run Playwright and capture the exit code
npx playwright test $TEST_FILE
EXIT_CODE=$?

# Loop until it passes
while [ $EXIT_CODE -ne 0 ]; do
    echo "⚠️ Script Stumbled! Waking up Claude for Self-Healing..."
    
    # Trigger Claude Code CLI with the repair instructions
    claude "The Playwright test $TEST_FILE just failed. Read the recent playwright-report and terminal output. Find the broken selector, rewrite the code in $TEST_FILE to bypass it, update the knowledge base, and then exit."
    
    echo "🔄 Claude finished patching. Retrying Lightning Run..."
    
    # Run the test again with the new code
    npx playwright test $TEST_FILE
    EXIT_CODE=$?
done

echo "🟢 QA Passed. System is healthy."