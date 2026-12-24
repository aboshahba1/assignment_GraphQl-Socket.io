import { GraphQLString, GraphQLList } from 'graphql';
import { UserType } from './auth.type.js';
import { createUserArgs, GetUserArgs } from './auth.args.js';
import authService from '../auth.service.js';
import { authentication_gql } from '../../../common/middleware/authentication.js';
import { ValidationGQL } from '../../../common/middleware/validation.js';
import { createUserSchema } from '../auth.validation.js';

// GraphQl part 
 let users = [
    {id: 1, name: "ahmed", age: 24 , gender: "male" },
    {id: 2, name: "mohamed", age: 25 , gender: "male" },
    {id: 3, name: "ibrahem", age: 27 , gender: "male" },
    {id: 4, name: "esraa", age: 28 , gender: "female" },
  ]
  
export class AuthFields {
    constructor ( ) {}
 
    query = () =>{
        return {
               getUser:{
                        type:UserType,
                        args:{authorization:{type :GraphQLString}},
                        resolve: async (parent:any,args:any) => {
                        const  result =await authentication_gql(args.authorization) as any
                          return result.user
                        }
                      },
                      getUsers:{
                        type: new GraphQLList(UserType),
                        resolve:(parent:any,args:any)=>{
                          return authService.getUsers()
                        }
                      }
        }
    }

    mutation=()=>{
        return {
            createUser: {
                type: UserType,
                args: createUserArgs,
                resolve: (parent: any, args: any) => {
                    const validatedData = ValidationGQL(createUserSchema)(args);
                    return authService.createUser(validatedData);
                }
            }
        }

    }
}
export default AuthFields