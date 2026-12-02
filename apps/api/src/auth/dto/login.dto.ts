// Body del login: { email, password }.
import{IsEmail,IsString,MinLength} from 'class-validator';

export class LoginDto{
    @IsEmail({},{message:'El Mail es obligatorio'})
    email: string;

    @IsString()
    @MinLength(1,{message:'La contraseña es obligatoria'})
    password: string;
}