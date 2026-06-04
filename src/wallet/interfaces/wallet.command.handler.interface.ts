import { Command } from './wallet.command.interface';

export interface DepositCommandHandlerInterface<T extends Command= Command> {
    handle(command: T): Promise<void>;
    name: string;
}
