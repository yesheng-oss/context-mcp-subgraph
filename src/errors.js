export class ToolError extends Error {
  constructor(code, message, recovery) {
    super(message);
    this.name = 'ToolError';
    this.code = code;
    this.recovery = recovery;
  }
}

export function errorResult(error) {
  return { error: {
    code: error instanceof ToolError ? error.code : 'TOOL_FAILED',
    message: error instanceof ToolError ? error.message : 'The tool could not complete the request.',
    recovery: error instanceof ToolError ? error.recovery : 'Check the tool arguments and project permissions, then retry.',
  } };
}
