import { GraphQLInt, GraphQLNonNull, GraphQLString } from "graphql";
import { UserGender } from "./auth.type.js";





export const createUserArgs = {
    fName: { type: new GraphQLNonNull(GraphQLString) },
    lName: { type: new GraphQLNonNull(GraphQLString) },
    email: { type: new GraphQLNonNull(GraphQLString) },
    password: { type: new GraphQLNonNull(GraphQLString) },
    age: { type: new GraphQLNonNull(GraphQLInt) },
    gender: { type: new GraphQLNonNull(UserGender) }
};

export const GetUserArgs=
            {
            id:{type:new GraphQLNonNull(GraphQLInt)}
        }