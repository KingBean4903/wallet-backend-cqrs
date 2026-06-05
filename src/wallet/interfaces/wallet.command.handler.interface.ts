import { Command } from './wallet.command.interface';

export interface CommandHandlerInterface<T extends Command= Command> {
    handle(command: T): Promise<void>;
    name: string;
}
