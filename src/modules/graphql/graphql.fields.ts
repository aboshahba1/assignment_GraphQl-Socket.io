import {  GraphQLSchema, GraphQLObjectType } from 'graphql';

import { AuthFields } from '../auth/graphql/auth.fields.js';

const authFields = new AuthFields()

  export const graphql_schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        name:"query",
        description: "graphql test",
        fields:{
       ...authFields.query
        }
      }),
      mutation: new GraphQLObjectType({
        name:"mutation",
        fields:{
         ...authFields.mutation
        }
      })
  })