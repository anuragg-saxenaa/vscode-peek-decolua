import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
    // Register peek definition provider
    const provider = new PeekDefinitionProvider();
    
    context.subscriptions.push(
        vscode.languages.registerDefinitionProvider(
            { pattern: '**/*' },
            provider
        )
    );

    // Register commands
    context.subscriptions.push(
        vscode.commands.registerCommand('vscode-peek.peekDefinition', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) return;
            
            const position = editor.selection.active;
            const location = await provider.provideDefinition(
                editor.document,
                position
            );
            
            if (location) {
                await vscode.commands.executeCommand(
                    'editor.action.peekDefinition',
                    location.uri,
                    location.range
                );
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vscode-peek.goToDefinition', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) return;
            
            const position = editor.selection.active;
            const location = await provider.provideDefinition(
                editor.document,
                position
            );
            
            if (location) {
                const doc = await vscode.workspace.openTextDocument(location.uri);
                await vscode.window.showTextDocument(doc, {
                    viewColumn: vscode.ViewColumn.Beside,
                    preserveFocus: true
                });
                const editor = vscode.window.activeTextEditor;
                if (editor) {
                    editor.selection = new vscode.Selection(location.range.start, location.range.end);
                    editor.revealRange(location.range);
                }
            }
        })
    );
}

class PeekDefinitionProvider implements vscode.DefinitionProvider {
    async provideDefinition(
        document: vscode.TextDocument,
        position: vscode.Position
    ): Promise<vscode.Location | null> {
        const wordRange = document.getWordRangeAtPosition(position);
        if (!wordRange) return null;
        
        const word = document.getText(wordRange);
        
        // Search in current document for symbol definitions
        const text = document.getText();
        const lines = text.split('\n');
        
        // Simple pattern matching for function/variable definitions
        const patterns = [
            new RegExp(`^(?:const|let|var|function|class|interface|type)\\s+${this.escapeRegExp(word)}\\s*[=({]`, 'm'),
            new RegExp(`^\\s*${this.escapeRegExp(word)}\\s*[:=]`, 'm'),
            new RegExp(`function\\s+${this.escapeRegExp(word)}\\s*\\(`, 'm'),
            new RegExp(`class\\s+${this.escapeRegExp(word)}\\s*[{]`, 'm'),
        ];
        
        for (let i = 0; i < lines.length; i++) {
            for (const pattern of patterns) {
                if (pattern.test(lines[i])) {
                    const startPos = new vscode.Position(i, 0);
                    const endPos = new vscode.Position(i, lines[i].length);
                    return new vscode.Location(document.uri, new vscode.Range(startPos, endPos));
                }
            }
        }
        
        // Search in workspace for other files
        const files = await vscode.workspace.findFiles('**/*.{ts,js,py,java}', '**/node_modules/**');
        
        for (const file of files) {
            if (file.fsPath === document.uri.fsPath) continue;
            
            try {
                const doc = await vscode.workspace.openTextDocument(file);
                const content = doc.getText();
                const lines = content.split('\n');
                
                for (let i = 0; i < lines.length; i++) {
                    for (const pattern of patterns) {
                        if (pattern.test(lines[i])) {
                            const startPos = new vscode.Position(i, 0);
                            const endPos = new vscode.Position(i, lines[i].length);
                            return new vscode.Location(file, new vscode.Range(startPos, endPos));
                        }
                    }
                }
            } catch (e) {
                // Skip files that can't be read
            }
        }
        
        return null;
    }
    
    private escapeRegExp(string: string): string {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
}

export function deactivate() {}