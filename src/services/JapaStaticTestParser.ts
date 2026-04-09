import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import ts from 'typescript';

import type { ParsedTestFile } from '@/models/ParsedTestFile';
import type { TestCase } from '@/models/TestCase';
import type { TestFile } from '@/models/TestFile';
import type { TestGroup } from '@/models/TestGroup';

export class JapaStaticTestParser {
  public async parse(projectRoot: string, testFile: TestFile): Promise<ParsedTestFile> {
    const sourceText = await readFile(join(projectRoot, testFile.filePath), 'utf8');
    const sourceFile = ts.createSourceFile(
      testFile.filePath,
      sourceText,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS
    );

    return {
      filePath: testFile.filePath,
      suite: testFile.suite,
      groups: this.extractGroups(sourceFile),
      ungroupedTests: this.extractUngroupedTests(sourceFile),
    };
  }

  private extractUngroupedTests(sourceFile: ts.SourceFile): TestCase[] {
    return sourceFile.statements
      .flatMap((statement) => this.extractTestFromStatement(statement))
      .filter((testCase): testCase is TestCase => testCase !== null);
  }

  private extractGroups(sourceFile: ts.SourceFile): TestGroup[] {
    const groups: TestGroup[] = [];

    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node) && this.isSupportedTestGroupCall(node)) {
        const group = this.createGroup(node);

        if (group) {
          groups.push(group);
        }
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);

    return groups;
  }

  private createGroup(callExpression: ts.CallExpression): TestGroup | null {
    const [nameArgument, callbackArgument] = callExpression.arguments;

    if (!this.isStringLiteral(nameArgument)) {
      return null;
    }

    if (!callbackArgument || !ts.isArrowFunction(callbackArgument)) {
      return null;
    }

    return {
      name: nameArgument.text,
      tests: this.extractTestsFromGroup(callbackArgument.body),
    };
  }

  private isSupportedTestGroupCall(callExpression: ts.CallExpression): boolean {
    return this.isTestGroupCall(callExpression) && !this.isTapVariant(callExpression);
  }

  private extractTestsFromGroup(groupBody: ts.ConciseBody): TestCase[] {
    if (!ts.isBlock(groupBody)) {
      return [];
    }

    return groupBody.statements
      .flatMap((statement) => this.extractTestFromStatement(statement))
      .filter((testCase): testCase is TestCase => testCase !== null);
  }

  private extractTestFromStatement(statement: ts.Statement): Array<TestCase | null> {
    if (!ts.isExpressionStatement(statement)) {
      return [];
    }

    const expression = statement.expression;

    if (!ts.isCallExpression(expression) || !this.isTestCall(expression)) {
      return [];
    }

    const [nameArgument] = expression.arguments;

    if (!this.isStringLiteral(nameArgument)) {
      return [];
    }

    return [{ name: nameArgument.text }];
  }

  private isTestGroupCall(callExpression: ts.CallExpression): boolean {
    const expression = callExpression.expression;

    return (
      ts.isPropertyAccessExpression(expression) &&
      expression.expression.getText() === 'test' &&
      expression.name.text === 'group'
    );
  }

  private isTestCall(callExpression: ts.CallExpression): boolean {
    return ts.isIdentifier(callExpression.expression) && callExpression.expression.text === 'test';
  }

  private isTapVariant(callExpression: ts.CallExpression): boolean {
    const parentNode = callExpression.parent;

    return (
      ts.isPropertyAccessExpression(parentNode) &&
      parentNode.expression === callExpression &&
      parentNode.name.text === 'tap'
    );
  }

  private isStringLiteral(node: ts.Node | undefined): node is ts.StringLiteral {
    return Boolean(node && ts.isStringLiteral(node));
  }
}
