"use client"

import {colors} from "@/theme/architect"
import UnreadBadge from "@/components/UnreadBadge"
import type React from "react"
import { useEffect, useRef, useState } from "react"
import {
  Animated,
  useWindowDimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type LayoutChangeEvent,
} from "react-native"



interface CategoryFilterProps {
  variant?: "editorial"
  unreadCounts?: Record<string, number>
  categories: string[]
  activeCategory: string
  onCategoryChange: (category: string) => void
}

interface CategoryLayout {
  [key: string]: {
    x: number
    width: number
  }
}

const CategoryFilter: React.FC<CategoryFilterProps> = ({ categories, activeCategory, onCategoryChange, unreadCounts, variant }) => {
  const { width } = useWindowDimensions()
  const scrollViewRef = useRef<ScrollView>(null)
  const [layouts, setLayouts] = useState<CategoryLayout>({})
  const indicatorAnim = useRef(new Animated.Value(0)).current
  const indicatorWidthAnim = useRef(new Animated.Value(0)).current

  // Store layout information when a category button is rendered
  const onCategoryLayout = (category: string, event: LayoutChangeEvent) => {
    const { x, width: itemWidth } = event.nativeEvent.layout
    setLayouts((prev) => ({
      ...prev,
      [category]: { x, width: itemWidth },
    }))
  }

  // Animate the indicator when the active category changes
  useEffect(() => {
    if (layouts[activeCategory]) {
      Animated.parallel([
        Animated.timing(indicatorAnim, {
          toValue: layouts[activeCategory].x,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(indicatorWidthAnim, {
          toValue: layouts[activeCategory].width,
          duration: 300,
          useNativeDriver: false,
        }),
      ]).start()

      // Scroll to make the active category visible
      scrollViewRef.current?.scrollTo({
        x: Math.max(0, layouts[activeCategory].x - width / 4),
        animated: true,
      })
    }
  }, [activeCategory, layouts, width])

  return (
    <View style={[styles.container,variant==="editorial"&&styles.editorialContainer]}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent,variant==="editorial"&&styles.editorialContent]}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            accessibilityRole="tab"
            accessibilityState={{selected: activeCategory === category}}
            style={[styles.categoryButton,variant==="editorial"&&styles.editorialButton,variant==="editorial"&&activeCategory===category&&styles.editorialActive]}
            onPress={() => onCategoryChange(category)}
            onLayout={(event) => onCategoryLayout(category, event)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.categoryText,
                variant==="editorial"&&styles.editorialText,
                activeCategory === category ? styles.activeCategoryText : styles.inactiveCategoryText,
                variant==="editorial"&&activeCategory===category&&styles.editorialActiveText,
              ]}
            >
              {category === "Mental" ? "Mind" : category === "Spiritual" ? "Balance" : category}
            </Text>
            {!!unreadCounts?.[category] && <View pointerEvents="none" style={variant==="editorial"?styles.editorialBadge:styles.unreadBadge}><UnreadBadge count={unreadCounts[category]} label="unread articles"/></View>}
          </TouchableOpacity>
        ))}

        {/* Animated indicator line */}
        {variant!=="editorial"&&<Animated.View
          style={[
            styles.indicator,
            {
              left: indicatorAnim,
              width: indicatorWidthAnim,
            },
          ]}
        />}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  editorialContainer:{borderBottomWidth:0,marginBottom:2,minHeight:44},
  editorialContent:{paddingHorizontal:22,paddingVertical:5,minHeight:44,gap:7},
  editorialButton:{flexDirection:"row",alignItems:"center",gap:5,paddingHorizontal:11,paddingVertical:7,minHeight:36,borderRadius:11,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface},
  editorialActive:{borderColor:"rgba(215,184,119,.55)",backgroundColor:colors.goldSoft},
  editorialText:{fontSize:14,lineHeight:18},editorialActiveText:{color:colors.gold},editorialBadge:{alignItems:"center",justifyContent:"center"},
  container: {
    minHeight: 50,
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
    // paddingHorizontal: 20,
    // paddingVertical: 20,
    marginBottom:20,
  },
  scrollContent: {
    paddingHorizontal: 12,
    alignItems: "center",
    minHeight: 50,
    paddingVertical: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    minHeight: 50,
    paddingVertical: 8,
    justifyContent: "center",
  },
  unreadBadge: { position: "absolute", top: 0, right: 0 },
  categoryText: {
    fontSize: 18,
    fontWeight: "600",
    lineHeight: 24,
    includeFontPadding: false,
  },
  activeCategoryText: {
    color: "#FFFFFF",
  },
  inactiveCategoryText: {
    color: 'rgba(255,255,255,0.5)',
  },
  indicator: {
    position: "absolute",
    bottom: 0,
    height: 3,
    backgroundColor: "#D7B877",
    borderRadius: 1.5,
  },
})

export default CategoryFilter
