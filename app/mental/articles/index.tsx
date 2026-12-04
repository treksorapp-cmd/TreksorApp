import ArticlesScreen from '@/app/article/index';
import {useLocalSearchParams} from "expo-router";

export default function MindArticles() {
  const {entry}=useLocalSearchParams<{entry?:string}>();
  return <ArticlesScreen key={entry||"library"} mode="stack" category="All Articles" />;
}
